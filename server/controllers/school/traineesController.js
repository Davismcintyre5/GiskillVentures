import Trainee from '../../models/Trainee.js';
import Enrollment from '../../models/Enrollment.js';
import Course from '../../models/Course.js';
import User from '../../models/User.js';
import Applicant from '../../models/Applicant.js';
import School from '../../models/School.js';
import Payment from '../../models/Payment.js';
import AuditLog from '../../models/AuditLog.js';
import ApiError from '../../utils/apiError.js';
import asyncHandler from '../../utils/asyncHandler.js';
import { success } from '../../utils/apiResponse.js';
import { getPagination, buildMeta } from '../../utils/pagination.js';
import { createAdmissionLetterPdf } from '../../services/admissionLetterPdfService.js';

export const listTrainees = asyncHandler(async (req, res) => {
  const { page, limit, skip } = getPagination(req.query);
  const filter = {};

  if (req.query.courseId) {
    const enrolledTraineeIds = await Enrollment.distinct('trainee', {
      course: req.query.courseId,
      status: { $in: ['active', 'completed'] },
    });
    filter._id = { $in: enrolledTraineeIds };
  }
  
  if (req.query.search) {
    filter.$or = [
      { name: { $regex: req.query.search, $options: 'i' } },
      { email: { $regex: req.query.search, $options: 'i' } },
      { admissionNumber: { $regex: req.query.search, $options: 'i' } },
    ];
  }

  const [items, total] = await Promise.all([
    Trainee.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
    Trainee.countDocuments(filter),
  ]);

  const onlineTraineeIds = items.length
    ? await Payment.distinct('trainee', {
      trainee: { $in: items.map((trainee) => trainee._id) },
      reference: /^ADMIT-/,
    })
    : [];
  const onlineTraineeIdSet = new Set(onlineTraineeIds.map(String));
  const traineesWithAdmissionSource = items.map((trainee) => ({
    ...trainee,
    admissionSource:
      trainee.admissionSource === 'online' || onlineTraineeIdSet.has(String(trainee._id))
        ? 'online'
        : 'manual',
  }));

  return success(res, { items: traineesWithAdmissionSource, meta: buildMeta(total, page, limit) }, 'OK');
});

export const getTrainee = asyncHandler(async (req, res) => {
  const trainee = await Trainee.findById(req.params.id).lean();
  if (!trainee) throw ApiError.notFound('Trainee not found');

  const enrollments = await Enrollment.find({ trainee: trainee._id })
    .populate('course', 'title slug feeCents')
    .lean();

  return success(res, { trainee, enrollments });
});

export const downloadTraineeAdmissionLetter = asyncHandler(async (req, res) => {
  const trainee = await Trainee.findById(req.params.id).lean();
  if (!trainee) throw ApiError.notFound('Trainee not found');

  const onlineApplicant = await Applicant.findOne({ traineeId: trainee._id, status: 'accepted' })
    .populate('courseId')
    .populate('traineeId', 'admissionNumber admissionDate')
    .lean();
  let applicant = onlineApplicant?.traineeId ? onlineApplicant : null;

  if (!applicant) {
    const enrollment = await Enrollment.findOne({ trainee: trainee._id })
      .populate('course', 'title')
      .sort({ enrolledAt: 1 })
      .lean();
    applicant = {
      name: trainee.name,
      courseId: enrollment?.course || null,
      courseName: enrollment?.course?.title || 'General Admission',
      referenceNumber: trainee.admissionNumber,
      traineeId: trainee,
    };
  }

  const school = await School.findOne().lean();
  const pdfBuffer = await createAdmissionLetterPdf(school, applicant);
  const safeAdmissionNumber = trainee.admissionNumber.replace(/[^a-z0-9-]/gi, '-');

  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('Cache-Control', 'private, no-store');
  res.setHeader('Content-Disposition', `attachment; filename="Admission-Letter-${safeAdmissionNumber}.pdf"`);
  res.setHeader('Content-Length', pdfBuffer.length);
  return res.send(pdfBuffer);
});

export const createTrainee = asyncHandler(async (req, res) => {
  const { 
    name, email, phone, idNumber, 
    dateOfBirth, gender, address, admissionDate 
  } = req.body;

  const normalizedEmail = email.toLowerCase().trim();

  const existingTrainee = await Trainee.findOne({ email: normalizedEmail });
  if (existingTrainee) throw ApiError.conflict('A trainee with this email already exists.');

  const existingApplicant = await Applicant.findOne({ email: normalizedEmail });
  if (existingApplicant) throw ApiError.conflict('This email belongs to an applicant. Admit the applicant instead.');

  const school = await School.findOne();
  let prefix = (school?.admissionPrefix || 'GSV').toUpperCase();
  prefix = prefix.replace(/\/+$/, ''); 
  
  const latestTrainee = await Trainee.findOne({
    admissionNumber: new RegExp(`^${prefix}/`)
  }).sort({ admissionNumber: -1 }).lean();

  let nextSeq = 1;
  if (latestTrainee && latestTrainee.admissionNumber) {
    const parts = latestTrainee.admissionNumber.split('/');
    const lastSeqStr = parts[parts.length - 1];
    const lastSeq = parseInt(lastSeqStr, 10);
    
    if (!isNaN(lastSeq)) {
      nextSeq = lastSeq + 1;
    }
  }

  const seq = String(nextSeq).padStart(4, '0');
  const admissionNumber = `${prefix}/${seq}`;

  const trainee = await Trainee.create({
    name, email: normalizedEmail, phone, admissionNumber, idNumber,
    dateOfBirth, gender, address,
    admissionSource: 'manual',
    admissionDate: admissionDate || new Date(),
  });

  return success(res, trainee, 'Trainee created');
});

export const updateTrainee = asyncHandler(async (req, res) => {
  const trainee = await Trainee.findById(req.params.id);
  if (!trainee) throw ApiError.notFound('Trainee not found');

  const allowedUpdates = [
    'name', 'email', 'phone', 'idNumber', 'gender', 
    'dateOfBirth', 'address', 'admissionDate', 'isActive', 'isSpecialist', 'specializations'
  ];

  if (req.body.email && req.body.email !== trainee.email) {
    const normalizedEmail = req.body.email.toLowerCase().trim();
    const existing = await Trainee.findOne({ email: normalizedEmail, _id: { $ne: trainee._id } });
    if (existing) throw ApiError.conflict('Another trainee is using this email.');
  }

  for (const key of allowedUpdates) {
    if (req.body[key] !== undefined) {
      trainee[key] = req.body[key];
    }
  }

  await trainee.save();

  await AuditLog.create({
    actor: req.user.id,
    actorRole: req.user.role,
    action: 'update_trainee',
    resource: 'Trainee',
    resourceId: trainee._id,
    after: { name: trainee.name, email: trainee.email },
  });

  return success(res, trainee, 'Trainee updated');
});

export const enrollTrainee = asyncHandler(async (req, res) => {
  const { courseId } = req.body;
  const traineeId = req.params.id;

  const trainee = await Trainee.findById(traineeId);
  if (!trainee) throw ApiError.notFound('Trainee not found');

  const course = await Course.findById(courseId);
  if (!course) throw ApiError.notFound('Course not found');

  const existing = await Enrollment.findOne({ trainee: traineeId, course: courseId });
  if (existing && existing.status === 'active') {
    throw ApiError.conflict('Trainee already enrolled in this course');
  }

  if (existing) {
    existing.status = 'active';
    existing.enrolledAt = new Date();
    await existing.save();
    return success(res, existing, 'Enrollment reactivated');
  }

  const enrollment = await Enrollment.create({
    trainee: traineeId,
    course: courseId,
    status: 'active',
    feeAtEnrollmentCents: course.feeCents,
    enrolledBy: req.user.id,
  });

  return success(res, enrollment, 'Trainee enrolled');
});

export const deleteTrainee = asyncHandler(async (req, res) => {
  const trainee = await Trainee.findById(req.params.id);
  if (!trainee) throw ApiError.notFound('Trainee not found');

  if (trainee.userId) {
    await User.findByIdAndDelete(trainee.userId);
  }

  await Enrollment.deleteMany({ trainee: trainee._id });
  await Trainee.findByIdAndDelete(req.params.id);

  await AuditLog.create({
    actor: req.user.id,
    actorRole: req.user.role,
    action: 'permanent_delete_trainee',
    resource: 'Trainee',
    resourceId: trainee._id,
    before: { name: trainee.name, email: trainee.email },
  });

  return success(res, null, 'Trainee deleted');
});

export default { 
  listTrainees,
  getTrainee,
  downloadTraineeAdmissionLetter,
  createTrainee,
  updateTrainee,
  enrollTrainee,
  deleteTrainee,
};