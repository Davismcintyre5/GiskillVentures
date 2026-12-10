import Applicant from '../../models/Applicant.js';
import Course from '../../models/Course.js';
import Trainee from '../../models/Trainee.js';
import ApiError from '../../utils/apiError.js';
import asyncHandler from '../../utils/asyncHandler.js';
import { success } from '../../utils/apiResponse.js';
import { dispatch } from '../../utils/dispatcher.js';
import { getBrand } from '../../config/brand.js';
import smsService from '../../services/smsService.js';
import emailService from '../../services/emailService.js';

export const submitApplication = asyncHandler(async (req, res) => {
  const { name, email, phone, courseId, courseName, message } = req.body;

  if (!name || !email || !phone) {
    throw ApiError.badRequest('Name, email and phone are required');
  }

  // 1. Check for existing Applicant
  const existingApplicant = await Applicant.findOne({ email: email.toLowerCase().trim() });
  if (existingApplicant) {
    throw ApiError.conflict('An application with this email already exists.');
  }

  // 2. Check for existing Trainee
  const existingTrainee = await Trainee.findOne({ email: email.toLowerCase().trim() });
  if (existingTrainee) {
    throw ApiError.conflict('This email is already registered as a trainee.');
  }

  let resolvedCourseName = courseName || '';
  if (courseId) {
    const course = await Course.findById(courseId).select('title').lean();
    if (!course) throw ApiError.badRequest('Invalid course');
    resolvedCourseName = course.title;
  }

  const applicant = await Applicant.create({
    name: String(name).trim(),
    email: String(email).toLowerCase().trim(),
    phone: String(phone).trim(),
    courseId: courseId || null,
    courseName: resolvedCourseName,
    message: message || '',
    status: 'pending',
  });

  const brand = await getBrand();

  dispatch(
    () => smsService.applicationReceived({
      to: applicant.phone,
      brand,
      name: applicant.name,
      courseName: resolvedCourseName,
    }),
    { occasion: 'applicationReceivedSms', applicantId: String(applicant._id) }
  );

  dispatch(
    () => emailService.applicationReceived({
      to: applicant.email,
      brand,
      name: applicant.name,
      courseName: resolvedCourseName,
    }),
    { occasion: 'applicationReceivedEmail', applicantId: String(applicant._id) }
  );

  dispatch(
    () => emailService.adminApplicationSubmitted({
      brand,
      name: applicant.name,
      email: applicant.email,
      phone: applicant.phone,
      courseName: resolvedCourseName,
      message: applicant.message,
    }),
    { occasion: 'adminApplicationSubmitted', applicantId: String(applicant._id) }
  );

  return success(res, { _id: applicant._id }, 'Application received');
});

export default { submitApplication };