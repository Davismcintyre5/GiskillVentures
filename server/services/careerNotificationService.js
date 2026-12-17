import env from '../config/env.js';
import { getBrand } from '../config/brand.js';
import User from '../models/User.js';
import emailService from './emailService.js';
import notificationService from './notificationService.js';
import logger from '../utils/logger.js';

const ADMIN_ROLES = ['super_admin', 'admin'];

const STATUS_MESSAGES = {
  submitted: {
    title: 'Career application submitted',
    label: 'Submitted',
    message: 'Your application has been received and is waiting for review.',
  },
  under_review: {
    title: 'Your application is under review',
    label: 'Under review',
    message: 'Our team is reviewing your application. We will let you know when there is an update.',
  },
  shortlisted: {
    title: 'You have been shortlisted',
    label: 'Shortlisted',
    message: 'Congratulations, you have been shortlisted. Our team will contact you about the next steps.',
  },
  accepted: {
    title: 'Your application was accepted',
    label: 'Accepted',
    message: 'Congratulations, your application has been accepted. Please check your email for next steps.',
  },
  rejected: {
    title: 'Update on your application',
    label: 'Not selected',
    message: 'Thank you for applying. We are unable to proceed with your application at this time.',
  },
};

const notifyAdminsInApp = async (admins, payload) => {
  await notificationService.createMany(
    admins.map(({ _id }) => _id),
    payload,
  );
};

export const notifyCareerApplicationSubmitted = async (careerRequest) => {
  try {
    await notificationService.createNotification({
      user: careerRequest.applicantUser,
      type: 'career_application_submitted',
      title: 'Application submitted',
      message: `Your application (${careerRequest.reference}) has been received and is waiting for review.`,
      data: {
        requestId: String(careerRequest._id),
        reference: careerRequest.reference,
        status: 'submitted',
      },
      link: '/career/applications',
    });

    const admins = await User.find({
      role: { $in: ADMIN_ROLES },
      isActive: true,
    }).select('_id email').lean();
    const adminUrl = new URL('/school/career-requests', env.APP_URL).toString();
    const notificationPayload = {
      type: 'career_application_submitted',
      title: 'New career application',
      message: `${careerRequest.applicant.name} (${careerRequest.reference}) submitted an application.`,
      data: {
        requestId: String(careerRequest._id),
        reference: careerRequest.reference,
        status: 'submitted',
      },
      link: '/school/career-requests',
    };
    await notifyAdminsInApp(admins, notificationPayload);

    const brand = await getBrand();
    await Promise.all([
      emailService.careerApplicationSubmitted({
        to: careerRequest.applicant.email,
        brand,
        name: careerRequest.applicant.name,
        reference: careerRequest.reference,
        applicationUrl: new URL('/career/applications', env.APP_URL).toString(),
      }),
      emailService.adminCareerApplicationSubmitted({
        brand,
        name: careerRequest.applicant.name,
        email: careerRequest.applicant.email,
        phone: careerRequest.applicant.phone,
        country: careerRequest.applicant.country,
        profession: careerRequest.applicant.profession,
        reference: careerRequest.reference,
        adminUrl,
      }),
    ]);
  } catch (error) {
    logger.error(
      { err: error, requestId: careerRequest._id, reference: careerRequest.reference },
      'Career application submission notifications failed',
    );
  }
};

export const notifyCareerApplicationPaymentFailed = async (careerRequest) => {
  try {
    await notificationService.createNotification({
      user: careerRequest.applicantUser,
      type: 'career_payment_failed',
      title: 'Application payment was not completed',
      message: `Payment for application ${careerRequest.reference} could not be confirmed. Retry it from My Applications.`,
      data: {
        requestId: String(careerRequest._id),
        reference: careerRequest.reference,
        status: 'payment_failed',
      },
      link: '/career/applications',
    });

    const brand = await getBrand();
    await emailService.careerPaymentFailed({
      to: careerRequest.applicant.email,
      brand,
      name: careerRequest.applicant.name,
      reference: careerRequest.reference,
      failureMessage: careerRequest.payment.failureMessage,
      applicationUrl: new URL('/career/applications', env.APP_URL).toString(),
    });
  } catch (error) {
    logger.error(
      { err: error, requestId: careerRequest._id, reference: careerRequest.reference },
      'Career application payment failure notifications failed',
    );
  }
};

export const notifyCareerApplicationStatus = async (careerRequest, status) => {
  const statusContent = STATUS_MESSAGES[status];
  if (!statusContent) return;

  try {
    await notificationService.createNotification({
      user: careerRequest.applicantUser,
      type: 'career_application_status',
      title: statusContent.title,
      message: `${statusContent.message} Reference: ${careerRequest.reference}.`,
      data: {
        requestId: String(careerRequest._id),
        reference: careerRequest.reference,
        status,
      },
      link: '/career/applications',
    });

    const brand = await getBrand();
    await emailService.careerApplicationStatusUpdated({
      to: careerRequest.applicant.email,
      brand,
      name: careerRequest.applicant.name,
      statusLabel: statusContent.label,
      message: statusContent.message,
      reference: careerRequest.reference,
      applicationUrl: new URL('/career/applications', env.APP_URL).toString(),
    });
  } catch (error) {
    logger.error(
      { err: error, requestId: careerRequest._id, reference: careerRequest.reference, status },
      'Career application status notifications failed',
    );
  }
};
