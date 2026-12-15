import Certificate from '../../models/Certificate.js';
import Enrollment from '../../models/Enrollment.js';
import Trainee from '../../models/Trainee.js';
import Course from '../../models/Course.js';
import School from '../../models/School.js';
import Payment from '../../models/Payment.js';
import Assessment from '../../models/Assessment.js';
import ApiError from '../../utils/apiError.js';
import asyncHandler from '../../utils/asyncHandler.js';
import { success } from '../../utils/apiResponse.js';
import { generateToken } from '../../utils/otp.js';
import env from '../../config/env.js';
import { generateCertificatePdf } from '../../services/certificatePdfService.js';
import { PAYMENT_STATUS } from '../../utils/constants.js';
import notificationService from '../../services/notificationService.js';
import { dispatch } from '../../utils/dispatcher.js';
import emailService from '../../services/emailService.js';
import { getBrand } from '../../config/brand.js';

const certificatePairKey = (traineeId, courseId) => `${traineeId}:${courseId}`;

export const listCertificates = asyncHandler(async (req, res) => {
  const certificates = await Certificate.find()
    .populate('trainee', 'name admissionNumber email phone')
    .populate('course', 'title feeCents')
    .populate('enrollment', 'feeAtEnrollmentCents status completedAt')
    .populate('issuedBy', 'role')
    .sort({ createdAt: -1 }).lean();

  const traineeIds = [...new Set(certificates.map((certificate) => certificate.trainee?._id?.toString()).filter(Boolean))];
  const courseIds = [...new Set(certificates.map((certificate) => certificate.course?._id?.toString()).filter(Boolean))];
  const [payments, assessments] = traineeIds.length && courseIds.length
    ? await Promise.all([
      Payment.find({
        trainee: { $in: traineeIds },
        course: { $in: courseIds },
        status: PAYMENT_STATUS.COMPLETED,
      }).select('trainee course amountCents').lean(),
      Assessment.find({
        trainee: { $in: traineeIds },
        course: { $in: courseIds },
      }).select('trainee course type title score maxScore passed feedback assessedAt').sort({ assessedAt: -1 }).lean(),
    ])
    : [[], []];

  const paidByPair = new Map();
  payments.forEach((payment) => {
    const key = certificatePairKey(payment.trainee, payment.course);
    paidByPair.set(key, (paidByPair.get(key) || 0) + payment.amountCents);
  });

  const assessmentsByPair = new Map();
  assessments.forEach((assessment) => {
    const key = certificatePairKey(assessment.trainee, assessment.course);
    const items = assessmentsByPair.get(key) || [];
    items.push(assessment);
    assessmentsByPair.set(key, items);
  });

  return success(res, certificates.map((certificate) => {
    const key = certificatePairKey(certificate.trainee?._id, certificate.course?._id);
    const expectedCents = certificate.enrollment?.feeAtEnrollmentCents || certificate.course?.feeCents || 0;
    const paidCents = paidByPair.get(key) || 0;

    return {
      ...certificate,
      status: certificate.status === 'issued' && certificate.issuedBy?.role === 'trainer'
        ? 'pending'
        : certificate.status,
      feeSummary: {
        expectedCents,
        paidCents,
        balanceCents: Math.max(0, expectedCents - paidCents),
      },
      assessments: assessmentsByPair.get(key) || [],
    };
  }));
});

export const issueCertificate = asyncHandler(async (req, res) => {
  const { traineeId, courseId } = req.body;

  const trainee = await Trainee.findById(traineeId);
  const course = await Course.findById(courseId);
  if (!trainee || !course) throw ApiError.notFound('Trainee or Course not found');

  const enrollment = await Enrollment.findOne({ trainee: traineeId, course: courseId, status: 'completed' });
  if (!enrollment) throw ApiError.badRequest('Trainee has not completed this course');

  const existing = await Certificate.findOne({ trainee: traineeId, course: courseId });
  if (existing) throw ApiError.conflict('Certificate already issued');

  const year = new Date().getFullYear();
  const count = await Certificate.countDocuments({ certificateNo: new RegExp(`^CERT-${year}-`) });
  const certificateNo = `CERT-${year}-${String(count + 1).padStart(4, '0')}`;
  const verificationId = generateToken(8); // e.g. "a1b2c3d4"

  const certificate = new Certificate({
    certificateNo, verificationId,
    trainee: traineeId, course: courseId, enrollment: enrollment._id,
    status: 'pending',
  });
  certificate.pdfUrl = `${env.API_URL.replace(/\/+$/, '')}/api/school/certificates/${certificate._id}/pdf`;
  await certificate.save();

  return success(res, certificate, 'Pending certificate created');
});

export const releaseCertificate = asyncHandler(async (req, res) => {
  const certificate = await Certificate.findById(req.params.id)
    .populate('trainee', 'name email userId')
    .populate('course', 'title feeCents')
    .populate('enrollment', 'feeAtEnrollmentCents')
    .populate('issuedBy', 'role')
    .lean();
  if (!certificate) throw ApiError.notFound('Certificate not found');
  const legacyPending = certificate.status === 'issued' && certificate.issuedBy?.role === 'trainer';
  if (certificate.status !== 'pending' && !legacyPending) {
    throw ApiError.conflict('Certificate is not pending review');
  }
  if (!certificate.trainee || !certificate.course || !certificate.enrollment) {
    throw ApiError.badRequest('Certificate details are incomplete and cannot be released');
  }

  const expectedCents = certificate.enrollment?.feeAtEnrollmentCents || certificate.course?.feeCents || 0;
  const payments = await Payment.find({
    trainee: certificate.trainee._id,
    course: certificate.course._id,
    status: PAYMENT_STATUS.COMPLETED,
  }).select('amountCents').lean();
  const paidCents = payments.reduce((sum, payment) => sum + payment.amountCents, 0);
  const balanceCents = Math.max(0, expectedCents - paidCents);
  if (balanceCents > 0) {
    throw ApiError.badRequest('Certificate cannot be released until all course fees are paid');
  }

  const brand = certificate.trainee.email ? await getBrand() : null;
  const releaseFilter = legacyPending
    ? { _id: certificate._id, status: 'issued', issuedBy: certificate.issuedBy._id }
    : { _id: certificate._id, status: 'pending' };
  const released = await Certificate.findOneAndUpdate(
    releaseFilter,
    { $set: { status: 'issued', issuedAt: new Date(), issuedBy: req.user.id } },
    { new: true },
  );
  if (!released) throw ApiError.conflict('Certificate is no longer pending review');

  if (certificate.trainee.userId) {
    await notificationService.createNotification({
      user: certificate.trainee.userId,
      type: 'certificate_issued',
      title: 'Certificate approved',
      message: `Your certificate for ${certificate.course.title} has been approved and is ready to download.`,
      data: { certificateId: released._id, courseId: certificate.course._id, certificateNo: released.certificateNo },
      link: '/trainee/certificates',
    });
  }

  if (certificate.trainee.email) {
    dispatch(() => emailService.certificateIssued({
      to: certificate.trainee.email,
      brand,
      name: certificate.trainee.name,
      courseName: certificate.course.title,
      certificateNo: released.certificateNo,
    }), {
      occasion: 'certificateIssued',
      traineeId: String(certificate.trainee._id),
      courseId: String(certificate.course._id),
    });
  }

  return success(res, released, 'Certificate released');
});

export const downloadCertificatePdf = asyncHandler(async (req, res) => {
  const certificate = await Certificate.findById(req.params.id)
    .populate('trainee', 'name admissionNumber')
    .populate('course', 'title')
    .populate('issuedBy', 'role')
    .lean();
  if (!certificate) throw ApiError.notFound('Certificate not found');
  if (certificate.status === 'pending' || certificate.issuedBy?.role === 'trainer') {
    throw ApiError.badRequest('Certificate is not available until it is released');
  }

  const school = await School.findOne().lean();
  const pdfBuffer = await generateCertificatePdf({ school, certificate });
  const safeCertificateNo = certificate.certificateNo.replace(/[^a-z0-9-]/gi, '-');

  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('Cache-Control', 'private, no-store');
  res.setHeader('Content-Disposition', `attachment; filename="Certificate-${safeCertificateNo}.pdf"`);
  res.setHeader('Content-Length', pdfBuffer.length);
  return res.send(pdfBuffer);
});

export default { listCertificates, issueCertificate, releaseCertificate, downloadCertificatePdf };