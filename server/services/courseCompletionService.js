import Certificate from '../models/Certificate.js';
import Course from '../models/Course.js';
import Enrollment from '../models/Enrollment.js';
import Trainee from '../models/Trainee.js';
import User from '../models/User.js';
import env from '../config/env.js';
import { getBrand } from '../config/brand.js';
import { ENROLLMENT_STATUS, ROLES } from '../utils/constants.js';
import { dispatch } from '../utils/dispatcher.js';
import emailService from './emailService.js';
import notificationService from './notificationService.js';

const createCertificate = async ({ traineeId, courseId, enrollmentId }) => {
  const existing = await Certificate.findOne({ trainee: traineeId, course: courseId }).lean();
  if (existing) return { certificate: existing, created: false };

  const year = new Date().getFullYear();
  const count = await Certificate.countDocuments({ certificateNo: new RegExp(`^CERT-${year}-`) });

  for (let attempt = 0; attempt < 5; attempt += 1) {
    const certificateNo = `CERT-${year}-${String(count + attempt + 1).padStart(4, '0')}`;
    const verificationId = `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;

    try {
      const certificate = new Certificate({
        certificateNo,
        verificationId,
        trainee: traineeId,
        course: courseId,
        enrollment: enrollmentId,
        status: 'pending',
      });
      certificate.pdfUrl = `${env.API_URL.replace(/\/+$/, '')}/api/school/certificates/${certificate._id}/pdf`;
      await certificate.save();
      return { certificate, created: true };
    } catch (err) {
      if (err?.code !== 11000) throw err;
      const existingForTrainee = await Certificate.findOne({
        trainee: traineeId,
        course: courseId,
      }).lean();
      if (existingForTrainee) return { certificate: existingForTrainee, created: false };
    }
  }

  throw new Error('Could not generate a unique certificate number');
};

export const completeCourseAndIssueCertificate = async ({
  traineeId,
  courseId,
}) => {
  const enrollment = await Enrollment.findOne({ trainee: traineeId, course: courseId });
  if (!enrollment) return null;

  if (enrollment.status === ENROLLMENT_STATUS.ACTIVE) {
    enrollment.status = ENROLLMENT_STATUS.COMPLETED;
    enrollment.completedAt = new Date();
    await enrollment.save();
  }

  const existing = await Certificate.findOne({ trainee: traineeId, course: courseId }).lean();
  if (existing) return existing;

  const [trainee, course] = await Promise.all([
    Trainee.findById(traineeId).lean(),
    Course.findById(courseId).select('title').lean(),
  ]);
  if (!trainee || !course) return null;

  const certificateResult = await createCertificate({
    traineeId,
    courseId,
    enrollmentId: enrollment._id,
  });
  if (!certificateResult.created) return certificateResult.certificate;
  const { certificate } = certificateResult;

  const superAdmins = await User.find({
    role: ROLES.SUPER_ADMIN,
    isActive: true,
  }).select('_id').lean();
  await notificationService.createMany(
    superAdmins.map((user) => user._id),
    {
      type: 'certificate_pending_review',
      title: 'Certificate awaiting review',
      message: `${trainee.name} completed ${course.title}. Certificate ${certificate.certificateNo} is awaiting review.`,
      data: {
        certificateId: certificate._id,
        courseId,
        traineeId,
        certificateNo: certificate.certificateNo,
      },
      link: '/school/certificates',
    },
  );

  if (trainee.userId) {
    await notificationService.createNotification({
      user: trainee.userId,
      type: 'course_completed',
      title: 'Course completed — certificate under review',
      message: `Congratulations on completing ${course.title}! Your certificate is ready for admin review and will be available after approval. Please make sure all course fees and payments are complete.`,
      data: {
        courseId,
      },
      link: '/trainee/payments',
    });
  }

  if (trainee.email) {
    const brand = await getBrand();
    dispatch(() => emailService.courseCompleted({
      to: trainee.email,
      brand,
      name: trainee.name,
      courseName: course.title,
    }), {
      occasion: 'courseCompleted',
      traineeId: String(traineeId),
      courseId: String(courseId),
    });
  }

  return certificate;
};

export default { completeCourseAndIssueCertificate };
