import Applicant from '../../models/Applicant.js';
import School from '../../models/School.js';
import Course from '../../models/Course.js';
import Trainee from '../../models/Trainee.js';
import AuditLog from '../../models/AuditLog.js';
import ApiError from '../../utils/apiError.js';
import asyncHandler from '../../utils/asyncHandler.js';
import { success } from '../../utils/apiResponse.js';
import { getPagination, buildMeta } from '../../utils/pagination.js';
import { createOfferLetterPdf } from '../../services/offerLetterPdfService.js';
import { uploadPdf } from '../../services/uploadService.js';
import { dispatch } from '../../utils/dispatcher.js';
import emailService from '../../services/emailService.js';
import smsService from '../../services/smsService.js';
import { getBrand } from '../../config/brand.js';
import env from '../../config/env.js';
import { getAdmissionLetterAppUrl } from '../../utils/admissionLetterUrl.js';

export const listApplicants = asyncHandler(async (req, res) => {
  const { page, limit, skip } = getPagination(req.query);
  const filter = {};
  if (req.query.status) filter.status = req.query.status;

  const [items, total] = await Promise.all([
    Applicant.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
    Applicant.countDocuments(filter),
  ]);

  return success(res, { items, meta: buildMeta(total, page, limit) }, 'OK');
});

export const acceptApplicant = asyncHandler(async (req, res) => {
  const applicant = await Applicant.findById(req.params.id);
  if (!applicant) throw ApiError.notFound('Applicant not found');
  if (applicant.status !== 'pending') throw ApiError.badRequest('Application already processed');

  const school = await School.findOne();
  if (!school) throw ApiError.notFound('School settings not found');
  
  let course = null;
  if (applicant.courseId) {
    course = await Course.findById(applicant.courseId);
    if (!course) throw ApiError.notFound('The course linked to this application no longer exists.');
  }

  const courseTitle = course ? course.title : 'General Admission';

  const prefix = (school?.shortName || 'GSV').toUpperCase();
  
  const latestApplicant = await Applicant.findOne({ 
    referenceNumber: new RegExp(`^REF/${prefix}`) 
  }).sort({ referenceNumber: -1 }).lean();

  let nextSeq = 1;
  if (latestApplicant && latestApplicant.referenceNumber) {
    const lastSeq = parseInt(latestApplicant.referenceNumber.replace(`REF/${prefix}`, ''), 10);
    if (!isNaN(lastSeq)) nextSeq = lastSeq + 1;
  }
  
  applicant.referenceNumber = `REF/${prefix}${String(nextSeq).padStart(4, '0')}`;

  const pdfBuffer = await createOfferLetterPdf(school, applicant, course);
  
  const uploadResult = await uploadPdf(pdfBuffer, { 
    folder: 'offer-letters', 
    publicId: `offer-${applicant.referenceNumber.replace(/\//g, '-')}` 
  });
  
  applicant.offerLetterUrl = uploadResult.secure_url;

  applicant.status = 'accepted';
  applicant.reviewedBy = req.user.id;
  applicant.reviewedAt = new Date();
  await applicant.save();

  const offerDownloadUrl = `${env.APP_URL}/offer-letter?ref=${applicant.referenceNumber}`;
  const admitUrl = `${env.APP_URL}/admit-online?ref=${applicant.referenceNumber}`;
  
  dispatch(
    async () => {
      const brand = await getBrand();
      await emailService.offerLetter({
        to: applicant.email,
        brand,
        name: applicant.name,
        courseName: courseTitle,
        referenceNumber: applicant.referenceNumber,
        downloadUrl: offerDownloadUrl,
        admitUrl,
      });
    },
    { occasion: 'offerLetter', applicantId: String(applicant._id) }
  );

  return success(res, applicant, 'Offer letter generated and sent');
});

export const rejectApplicant = asyncHandler(async (req, res) => {
  const { reason } = req.body;
  const applicant = await Applicant.findById(req.params.id);
  if (!applicant) throw ApiError.notFound('Applicant not found');
  if (applicant.status !== 'pending') throw ApiError.badRequest('Application already processed');

  applicant.status = 'rejected';
  applicant.rejectionReason = reason || 'No reason provided';
  applicant.reviewedBy = req.user.id;
  applicant.reviewedAt = new Date();
  await applicant.save();

  const brand = await getBrand();
  
  dispatch(() => emailService.applicationRejected({ to: applicant.email, brand, name: applicant.name }), { occasion: 'appRejected' });
  dispatch(() => smsService.applicationRejected({ to: applicant.phone, brand, name: applicant.name }), { occasion: 'appRejectedSms' });

  return success(res, applicant, 'Applicant rejected');
});

export const resendOfferLetter = asyncHandler(async (req, res) => {
  const applicant = await Applicant.findById(req.params.id);
  if (!applicant) throw ApiError.notFound('Applicant not found');
  if (applicant.status !== 'accepted') throw ApiError.badRequest('Applicant has not been accepted yet');

  const brand = await getBrand();
  const offerDownloadUrl = `${env.APP_URL}/offer-letter?ref=${applicant.referenceNumber}`;
  const admitUrl = `${env.APP_URL}/admit-online?ref=${applicant.referenceNumber}`;
  
  dispatch(
    () => emailService.offerLetter({ 
      to: applicant.email, 
      brand, 
      name: applicant.name, 
      courseName: applicant.courseName || 'General Admission',
      referenceNumber: applicant.referenceNumber,
      downloadUrl: offerDownloadUrl,
      admitUrl: admitUrl
    }),
    { occasion: 'offerLetterResend', applicantId: String(applicant._id) }
  );

  return success(res, null, 'Offer letter resent');
});

export const admitApplicant = asyncHandler(async (req, res) => {
  const applicant = await Applicant.findById(req.params.id);
  if (!applicant) throw ApiError.notFound('Applicant not found');
  if (applicant.status !== 'accepted') throw ApiError.badRequest('Applicant must be accepted first');
  if (applicant.traineeId) throw ApiError.badRequest('Applicant already admitted');

  const existingTrainee = await Trainee.findOne({ email: applicant.email });
  if (existingTrainee) {
    throw ApiError.conflict('A trainee with this email already exists.');
  }

  const school = await School.findOne();
  let prefix = (school?.admissionPrefix || 'GSV').toUpperCase();
  prefix = prefix.replace(/\/+$/, ''); 
  
  const latestTrainee = await Trainee.findOne({
    admissionNumber: new RegExp(`^${prefix}/`)
  }).sort({ admissionNumber: -1 }).lean();

  let nextSeq = 1;
  if (latestTrainee && latestTrainee.admissionNumber) {
    const parts = latestTrainee.admissionNumber.split('/');
    const lastSeq = parseInt(parts[parts.length - 1], 10);
    if (!isNaN(lastSeq)) nextSeq = lastSeq + 1;
  }

  const seq = String(nextSeq).padStart(4, '0');
  const admissionNumber = `${prefix}/${seq}`;

  const trainee = await Trainee.create({
    name: applicant.name,
    email: applicant.email,
    phone: applicant.phone,
    admissionNumber,
    admissionSource: 'manual',
    admissionDate: new Date(),
  });

  applicant.traineeId = trainee._id;
  await applicant.save();

  const brand = await getBrand();
  const loginUrl = `${env.APP_URL}/trainee/auth/register`;
  
  dispatch(
    () => emailService.admissionLetter({ 
      to: applicant.email, 
      brand, 
      name: applicant.name, 
      admissionNumber,
      courseName: applicant.courseName || 'General Admission',
      admissionLetterUrl: getAdmissionLetterAppUrl(applicant.referenceNumber),
    }),
    { occasion: 'admissionLetter', traineeId: String(trainee._id) }
  );

  return success(res, trainee, 'Applicant admitted successfully');
});

export const deleteApplicant = asyncHandler(async (req, res) => {
  const applicant = await Applicant.findById(req.params.id);
  if (!applicant) throw ApiError.notFound('Applicant not found');

  await Applicant.findByIdAndDelete(req.params.id);

  await AuditLog.create({
    actor: req.user.id,
    actorRole: req.user.role,
    action: 'delete_applicant',
    resource: 'Applicant',
    resourceId: applicant._id,
    before: { name: applicant.name, email: applicant.email },
  });

  return success(res, null, 'Applicant deleted');
});

export default { 
  listApplicants, acceptApplicant, rejectApplicant, resendOfferLetter, admitApplicant, deleteApplicant 
};