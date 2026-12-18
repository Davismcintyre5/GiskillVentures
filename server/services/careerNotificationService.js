import env from '../config/env.js';
import { getBrand } from '../config/brand.js';
import User from '../models/User.js';
import Service from '../models/Service.js';
import emailService from './emailService.js';
import notificationService from './notificationService.js';
import { dispatch, dispatchAll } from '../utils/dispatcher.js';
import logger from '../utils/logger.js';

const ADMIN_ROLES = ['super_admin', 'admin'];
const CAREER_ROLE = 'career_applicant';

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
    dispatch(
      () => emailService.careerApplicationSubmitted({
        to: careerRequest.applicant.email,
        brand,
        name: careerRequest.applicant.name,
        reference: careerRequest.reference,
        applicationUrl: new URL('/career/applications', env.APP_URL).toString(),
      }),
      { occasion: 'careerApplicationSubmitted', requestId: String(careerRequest._id) },
    );
    dispatch(
      () => emailService.adminCareerApplicationSubmitted({
        brand,
        name: careerRequest.applicant.name,
        email: careerRequest.applicant.email,
        phone: careerRequest.applicant.phone,
        country: careerRequest.applicant.country,
        profession: careerRequest.applicant.profession,
        reference: careerRequest.reference,
        adminUrl,
      }),
      { occasion: 'adminCareerApplicationSubmitted', requestId: String(careerRequest._id) },
    );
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
    dispatch(
      () => emailService.careerPaymentFailed({
        to: careerRequest.applicant.email,
        brand,
        name: careerRequest.applicant.name,
        reference: careerRequest.reference,
        failureMessage: careerRequest.payment.failureMessage,
        applicationUrl: new URL('/career/applications', env.APP_URL).toString(),
      }),
      { occasion: 'careerPaymentFailed', requestId: String(careerRequest._id) },
    );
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
    dispatch(
      () => emailService.careerApplicationStatusUpdated({
        to: careerRequest.applicant.email,
        brand,
        name: careerRequest.applicant.name,
        statusLabel: statusContent.label,
        message: statusContent.message,
        reference: careerRequest.reference,
        applicationUrl: new URL('/career/applications', env.APP_URL).toString(),
      }),
      { occasion: 'careerApplicationStatusUpdated', requestId: String(careerRequest._id), status },
    );
  } catch (error) {
    logger.error(
      { err: error, requestId: careerRequest._id, reference: careerRequest.reference, status },
      'Career application status notifications failed',
    );
  }
};

export const notifyCareerOpportunityPublished = async (serviceRequest) => {
  try {
    const users = await User.find({
      role: CAREER_ROLE,
      isActive: true,
    }).select('_id email name').lean();
    const payload = {
      type: 'career_opportunity_published',
      title: 'New Career opportunity',
      message: `${serviceRequest.serviceName} is now open for bids.`,
      data: {
        serviceRequestId: String(serviceRequest._id),
        reference: serviceRequest.reference,
        status: 'published',
      },
      link: '/career/opportunities',
    };
    await notifyAdminsInApp(users, payload);

    const brand = await getBrand();
    const opportunityUrl = new URL('/career/opportunities', env.APP_URL).toString();
    dispatchAll(
      users,
      ({ email, name }) => emailService.careerOpportunityPublished({
        to: email,
        brand,
        name,
        serviceName: serviceRequest.serviceName,
        opportunityUrl,
      }),
      { occasion: 'careerOpportunityPublished', serviceRequestId: String(serviceRequest._id) },
    );
  } catch (error) {
    logger.error(
      { err: error, serviceRequestId: serviceRequest._id },
      'Career opportunity publication notifications failed',
    );
  }
};

export const notifyCareerBidAwarded = async (bid, serviceRequest) => {
  try {
    const applicant = await User.findById(bid.applicantUser)
      .select('email name')
      .lean();
    if (!applicant) return;
    await notificationService.createNotification({
      user: bid.applicantUser,
      type: 'career_bid_awarded',
      title: 'Your bid was awarded',
      message: `Congratulations, your bid for ${serviceRequest.serviceName} has been awarded.`,
      data: {
        bidId: String(bid._id),
        serviceRequestId: String(serviceRequest._id),
        status: 'awarded',
      },
      link: '/career/bids',
    });

    const service = await Service.findById(serviceRequest.service)
      .select('allowCareerContactSharing')
      .lean();
    const canShareContact = service?.allowCareerContactSharing === true;
    const brand = await getBrand();
    dispatch(
      () => emailService.careerBidAwarded({
        to: applicant.email,
        brand,
        name: applicant.name,
        serviceName: serviceRequest.serviceName,
        bidUrl: new URL('/career/bids', env.APP_URL).toString(),
        customerName: canShareContact ? serviceRequest.contact.name : '',
        customerEmail: canShareContact ? serviceRequest.contact.email : '',
        customerPhone: canShareContact ? serviceRequest.contact.phone : '',
        customerCountry: canShareContact ? serviceRequest.contact.country : '',
        customerDetails: serviceRequest.details,
        customerRequestUrl: serviceRequest.requestUrl,
        customerAttachments: serviceRequest.requestAttachments,
      }),
      { occasion: 'careerBidAwarded', bidId: String(bid._id) },
    );
  } catch (error) {
    logger.error(
      { err: error, bidId: bid._id, serviceRequestId: serviceRequest._id },
      'Career bid award notifications failed',
    );
  }
};

export const notifyCareerBidSubmitted = async (bid, serviceRequest) => {
  try {
    const admins = await User.find({
      role: { $in: ADMIN_ROLES },
      isActive: true,
    }).select('_id').lean();
    await notifyAdminsInApp(admins, {
      type: 'career_bid_submitted',
      title: 'Career bidder submitted work',
      message: `${bid.applicant.name} submitted completed work for ${serviceRequest.serviceName}.`,
      data: {
        bidId: String(bid._id),
        serviceRequestId: String(serviceRequest._id),
        status: 'submitted',
      },
      link: '/school/career-bids',
    });

    const brand = await getBrand();
    dispatch(
      () => emailService.adminCareerBidSubmitted({
        brand,
        applicantName: bid.applicant.name,
        serviceName: serviceRequest.serviceName,
        adminUrl: new URL('/school/career-bids', env.APP_URL).toString(),
      }),
      { occasion: 'adminCareerBidSubmitted', bidId: String(bid._id) },
    );
  } catch (error) {
    logger.error(
      { err: error, bidId: bid._id, serviceRequestId: serviceRequest._id },
      'Career bid submission notifications failed',
    );
  }
};

export const notifyCareerProposalSubmitted = async (bid, serviceRequest) => {
  try {
    const admins = await User.find({
      role: { $in: ADMIN_ROLES },
      isActive: true,
    }).select('_id').lean();
    await notifyAdminsInApp(admins, {
      type: 'career_proposal_submitted',
      title: 'New Career bid',
      message: `${bid.applicant.name} submitted a proposal for ${serviceRequest.serviceName}.`,
      data: {
        bidId: String(bid._id),
        serviceRequestId: String(serviceRequest._id),
        status: 'submitted',
      },
      link: '/school/career-bids',
    });

    const brand = await getBrand();
    dispatch(
      () => emailService.adminCareerProposalSubmitted({
        brand,
        applicantName: bid.applicant.name,
        applicantEmail: bid.applicant.email,
        applicantPhone: bid.applicant.phone,
        profession: bid.applicant.profession,
        serviceName: serviceRequest.serviceName,
        proposal: bid.proposal,
        adminUrl: new URL('/school/career-bids', env.APP_URL).toString(),
      }),
      { occasion: 'adminCareerProposalSubmitted', bidId: String(bid._id) },
    );
  } catch (error) {
    logger.error(
      { err: error, bidId: bid._id, serviceRequestId: serviceRequest._id },
      'Career proposal submission notifications failed',
    );
  }
};

export const notifyCareerOpportunityCompleted = async (serviceRequest, bid) => {
  try {
    const applicant = await User.findById(bid.applicantUser)
      .select('email name')
      .lean();
    if (!applicant) return;
    await notificationService.createNotification({
      user: bid.applicantUser,
      type: 'career_opportunity_completed',
      title: 'Your submitted work was delivered',
      message: `Admin delivered your work for ${serviceRequest.serviceName} to the service owner.`,
      data: {
        bidId: String(bid._id),
        serviceRequestId: String(serviceRequest._id),
        status: 'completed',
      },
      link: '/career/bids',
    });

    const brand = await getBrand();
    dispatch(
      () => emailService.careerOpportunityCompleted({
        to: applicant.email,
        brand,
        name: applicant.name,
        serviceName: serviceRequest.serviceName,
        bidUrl: new URL('/career/bids', env.APP_URL).toString(),
      }),
      { occasion: 'careerOpportunityCompleted', bidId: String(bid._id) },
    );
  } catch (error) {
    logger.error(
      { err: error, bidId: bid._id, serviceRequestId: serviceRequest._id },
      'Career opportunity completion notifications failed',
    );
  }
};
