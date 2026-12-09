import Certificate from '../../models/Certificate.js';
import Enrollment from '../../models/Enrollment.js';
import Trainee from '../../models/Trainee.js';
import Course from '../../models/Course.js';
import ApiError from '../../utils/apiError.js';
import asyncHandler from '../../utils/asyncHandler.js';
import { success } from '../../utils/apiResponse.js';
import { generateToken } from '../../utils/otp.js';

export const listCertificates = asyncHandler(async (req, res) => {
  const certificates = await Certificate.find()
    .populate('trainee', 'name admissionNumber')
    .populate('course', 'title')
    .sort({ issuedAt: -1 }).lean();
  return success(res, certificates);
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

  const certificate = await Certificate.create({
    certificateNo, verificationId,
    trainee: traineeId, course: courseId, enrollment: enrollment._id,
    pdfUrl: 'pending-generation', // In a real app, trigger PDF generation here
    issuedBy: req.user.id,
  });

  return success(res, certificate, 'Certificate issued');
});

export default { listCertificates, issueCertificate };