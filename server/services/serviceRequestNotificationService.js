import User from '../models/User.js';
import { getBrand } from '../config/brand.js';
import env from '../config/env.js';
import { formatMoney } from '../utils/money.js';
import notificationService from './notificationService.js';
import emailService from './emailService.js';
import Service from '../models/Service.js';
import { dispatch } from '../utils/dispatcher.js';

const ADMIN_ROLES = ['super_admin', 'admin'];

const getAdminUsers = () => User.find({
  role: { $in: ADMIN_ROLES },
  isActive: true,
}).select('_id').lean();

const getAdminServiceRequestsUrl = () => new URL('/school/service-requests', env.APP_URL).toString();

const getStaffRequestsUrl = (role) => new URL(
  role === 'trainer' ? '/teacher/service-requests' : '/school/assigned-services',
  env.APP_URL,
).toString();

const getStatusUrl = (reference) => {
  const url = new URL('/services/track', env.APP_URL);
  url.searchParams.set('reference', reference);
  return url.toString();
};

export const notifyServiceRequestReceived = async (serviceRequest) => {
  const admins = await getAdminUsers();
  await notificationService.createMany(
    admins.map(({ _id }) => _id),
    {
      type: 'service_request_received',
      title: 'New service request',
      message: `${serviceRequest.serviceName} (${serviceRequest.reference}) is waiting for assignment.`,
      data: {
        serviceRequestId: String(serviceRequest._id),
        reference: serviceRequest.reference,
      },
      link: '/school/service-requests',
    },
  );

  const brand = await getBrand();
  dispatch(
    () => emailService.adminServiceRequestReceived({
      brand,
      name: serviceRequest.contact.name,
      email: serviceRequest.contact.email,
      phone: serviceRequest.contact.phone,
      country: serviceRequest.contact.country,
      serviceName: serviceRequest.serviceName,
      reference: serviceRequest.reference,
      amountFormatted: formatMoney(serviceRequest.payment.amountMinor, serviceRequest.payment.currency),
      requestUrl: serviceRequest.requestUrl,
      adminUrl: getAdminServiceRequestsUrl(),
      details: serviceRequest.details,
      attachments: serviceRequest.requestAttachments,
    }),
    { occasion: 'adminServiceRequestReceived', serviceRequestId: String(serviceRequest._id) },
  );
};

export const notifyServiceRequestAssigned = async (serviceRequest, assignee) => {
  const workUrl = getStaffRequestsUrl(assignee.role);
  const notification = notificationService.createNotification({
    user: assignee._id,
    type: 'service_request_assigned',
    title: 'Service request assigned',
    message: `${serviceRequest.serviceName} (${serviceRequest.reference}) has been assigned to you.`,
    data: {
      serviceRequestId: String(serviceRequest._id),
      reference: serviceRequest.reference,
    },
    link: workUrl,
  });
  dispatch(
    async () => {
      const brand = await getBrand();
      await emailService.serviceRequestAssigned({
      to: assignee.email,
      brand,
      name: assignee.name,
      serviceName: serviceRequest.serviceName,
      reference: serviceRequest.reference,
      amountFormatted: formatMoney(serviceRequest.payment.amountMinor, serviceRequest.payment.currency),
      pricingType: serviceRequest.pricingType,
      hourlyRateFormatted: serviceRequest.pricingType === 'hourly'
        ? formatMoney(serviceRequest.servicePriceUsdCents, 'USD')
        : '',
      estimatedHours: serviceRequest.estimatedHours,
      requesterName: serviceRequest.contact.name,
      requesterEmail: serviceRequest.contact.email,
      requesterPhone: serviceRequest.contact.phone,
      requesterCountry: serviceRequest.contact.country,
      details: serviceRequest.details,
      requestUrl: serviceRequest.requestUrl,
      requestAttachments: serviceRequest.requestAttachments,
      workUrl,
      });
    },
    { occasion: 'serviceRequestAssigned', serviceRequestId: String(serviceRequest._id) },
  );
  await notification;
};

export const notifyServiceRequestPaymentRequested = async (serviceRequest, assignedUser = null) => {
  if (serviceRequest.payment.status === 'paid') return;
  const brand = await getBrand();
  const service = await Service.findById(serviceRequest.service)
    .select('allowCareerContactSharing')
    .lean();
  const canShareContact = service?.allowCareerContactSharing === true;
  dispatch(
    () => emailService.serviceRequestPaymentRequested({
      to: serviceRequest.contact.email,
      brand,
      name: serviceRequest.contact.name,
      serviceName: serviceRequest.serviceName,
      reference: serviceRequest.reference,
      amountFormatted: formatMoney(serviceRequest.payment.amountMinor, serviceRequest.payment.currency),
      statusUrl: getStatusUrl(serviceRequest.reference),
      assignedName: canShareContact ? assignedUser?.name || '' : '',
      assignedEmail: canShareContact ? assignedUser?.email || '' : '',
      assignedPhone: canShareContact ? assignedUser?.phone || '' : '',
    }),
    { occasion: 'serviceRequestPaymentRequested', serviceRequestId: String(serviceRequest._id) },
  );
};

export const notifyServiceRequestMeetingRequested = async (serviceRequest, worker, type) => {
  const isLiveSession = type === 'live_session';
  const requestLabel = isLiveSession ? 'live session' : 'physical meetup';
  const title = isLiveSession ? 'Live session requested' : 'Physical meetup requested';
  const message = `${serviceRequest.contact.name} requested a ${requestLabel} for ${serviceRequest.serviceName}.`;
  const admins = await getAdminUsers();
  await notificationService.createMany(
    admins.map(({ _id }) => _id),
    {
      type: 'service_request_meeting_requested',
      title,
      message,
      data: {
        serviceRequestId: String(serviceRequest._id),
        reference: serviceRequest.reference,
        meetingType: type,
      },
      link: '/school/service-requests',
    },
  );

  const workerNotificationLink = worker.role === 'career_applicant'
    ? '/career/bids'
    : getStaffRequestsUrl(worker.role);
  const workUrl = worker.role === 'career_applicant'
    ? new URL('/career/bids', env.APP_URL).toString()
    : getStaffRequestsUrl(worker.role);
  await notificationService.createNotification({
    user: worker._id,
    type: 'service_request_meeting_requested',
    title,
    message,
    data: {
      serviceRequestId: String(serviceRequest._id),
      reference: serviceRequest.reference,
      meetingType: type,
    },
    link: workerNotificationLink,
  });

  const brand = await getBrand();
  dispatch(
    () => emailService.serviceRequestMeetingRequested({
      to: worker.email,
      brand,
      name: worker.name,
      serviceName: serviceRequest.serviceName,
      reference: serviceRequest.reference,
      requestLabel,
      customerName: serviceRequest.contact.name,
      customerEmail: serviceRequest.contact.email,
      customerPhone: serviceRequest.contact.phone,
      customerCountry: serviceRequest.contact.country,
      details: serviceRequest.details,
      workUrl,
    }),
    { occasion: 'serviceRequestMeetingRequested', serviceRequestId: String(serviceRequest._id) },
  );
  dispatch(
    () => emailService.adminServiceRequestMeetingRequested({
      brand,
      serviceName: serviceRequest.serviceName,
      reference: serviceRequest.reference,
      requestLabel,
      customerName: serviceRequest.contact.name,
      customerEmail: serviceRequest.contact.email,
      customerPhone: serviceRequest.contact.phone,
      customerCountry: serviceRequest.contact.country,
      workerName: worker.name,
      workerEmail: worker.email,
      workerPhone: worker.phone,
      adminUrl: getAdminServiceRequestsUrl(),
    }),
    { occasion: 'adminServiceRequestMeetingRequested', serviceRequestId: String(serviceRequest._id) },
  );
};

export const notifyServiceRequestWorkSubmitted = async (serviceRequest) => {
  const admins = await getAdminUsers();
  await notificationService.createMany(
    admins.map(({ _id }) => _id),
    {
      type: 'service_request_work_submitted',
      title: 'Service work awaiting review',
      message: `Work for ${serviceRequest.serviceName} (${serviceRequest.reference}) is ready for review.`,
      data: {
        serviceRequestId: String(serviceRequest._id),
        reference: serviceRequest.reference,
      },
      link: '/school/service-requests',
    },
  );

  const brand = await getBrand();
  dispatch(
    () => emailService.adminServiceWorkSubmitted({
      brand,
    serviceName: serviceRequest.serviceName,
    reference: serviceRequest.reference,
    amountFormatted: formatMoney(serviceRequest.payment.amountMinor, serviceRequest.payment.currency),
    pricingType: serviceRequest.pricingType,
    hourlyRateFormatted: serviceRequest.pricingType === 'hourly'
      ? formatMoney(serviceRequest.servicePriceUsdCents, 'USD')
      : '',
    estimatedHours: serviceRequest.estimatedHours,
    requesterName: serviceRequest.contact.name,
    requesterEmail: serviceRequest.contact.email,
    details: serviceRequest.details,
    requestUrl: serviceRequest.requestUrl,
    requestAttachments: serviceRequest.requestAttachments,
    requesterMessage: serviceRequest.submission?.message || '',
    deliverableUrl: serviceRequest.submission?.url || '',
    deliverableAttachments: serviceRequest.submission?.attachments || [],
      reviewUrl: getAdminServiceRequestsUrl(),
    }),
    { occasion: 'adminServiceWorkSubmitted', serviceRequestId: String(serviceRequest._id) },
  );
};

export const notifyServiceRequestFeedback = async (serviceRequest, feedback) => {
  const admins = await getAdminUsers();
  await notificationService.createMany(
    admins.map(({ _id }) => _id),
    {
      type: 'service_request_feedback',
      title: 'Customer feedback received',
      message: `${feedback.type} received for ${serviceRequest.serviceName} (${serviceRequest.reference}).`,
      data: {
        serviceRequestId: String(serviceRequest._id),
        feedbackId: String(feedback._id),
        reference: serviceRequest.reference,
      },
      link: '/school/service-requests',
    },
  );

  const brand = await getBrand();
  dispatch(
    () => emailService.adminServiceRequestFeedback({
      brand,
    serviceName: serviceRequest.serviceName,
    reference: serviceRequest.reference,
    feedbackType: feedback.type,
    message: feedback.message,
    attachments: feedback.attachments,
      reviewUrl: getAdminServiceRequestsUrl(),
    }),
    { occasion: 'adminServiceRequestFeedback', serviceRequestId: String(serviceRequest._id) },
  );
};

export const notifyServiceRequestRedoAssigned = async (serviceRequest, assignee, feedback) => {
  const workUrl = getStaffRequestsUrl(assignee.role);
  const instructions = feedback.adminResponse || feedback.message;
  const notification = notificationService.createNotification({
    user: assignee._id,
    type: 'service_request_redo_approved',
    title: 'Service redo approved',
    message: `A redo for ${serviceRequest.serviceName} (${serviceRequest.reference}) is assigned to you. ${instructions}`,
    data: {
      serviceRequestId: String(serviceRequest._id),
      feedbackId: String(feedback._id),
      reference: serviceRequest.reference,
    },
    link: workUrl,
  });
  dispatch(
    async () => {
      const brand = await getBrand();
      await emailService.serviceRequestRedoAssigned({
        to: assignee.email,
        brand,
        name: assignee.name,
        serviceName: serviceRequest.serviceName,
        reference: serviceRequest.reference,
        feedbackMessage: instructions,
        workUrl,
      });
    },
    { occasion: 'serviceRequestRedoAssigned', serviceRequestId: String(serviceRequest._id) },
  );
  await notification;
};

export const notifyServiceRequestRevisionRequested = async (serviceRequest, assignee) => {
  const workUrl = getStaffRequestsUrl(assignee.role);
  const notification = notificationService.createNotification({
    user: assignee._id,
    type: 'service_request_revision_requested',
    title: 'Changes requested on service work',
    message: `Admin requested changes to ${serviceRequest.serviceName} (${serviceRequest.reference}).`,
    data: {
      serviceRequestId: String(serviceRequest._id),
      reference: serviceRequest.reference,
    },
    link: workUrl,
  });
  dispatch(
    async () => {
      const brand = await getBrand();
      await emailService.serviceRequestRevisionRequested({
        to: assignee.email,
        brand,
        name: assignee.name,
        serviceName: serviceRequest.serviceName,
        reference: serviceRequest.reference,
        message: serviceRequest.review.message,
        workUrl,
      });
    },
    { occasion: 'serviceRequestRevisionRequested', serviceRequestId: String(serviceRequest._id) },
  );
  await notification;
};

export default {
  notifyServiceRequestReceived,
  notifyServiceRequestAssigned,
  notifyServiceRequestPaymentRequested,
  notifyServiceRequestMeetingRequested,
  notifyServiceRequestWorkSubmitted,
  notifyServiceRequestFeedback,
  notifyServiceRequestRedoAssigned,
  notifyServiceRequestRevisionRequested,
};
