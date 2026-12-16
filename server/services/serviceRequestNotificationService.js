import User from '../models/User.js';
import { getBrand } from '../config/brand.js';
import env from '../config/env.js';
import { formatMoney } from '../utils/money.js';
import notificationService from './notificationService.js';
import emailService from './emailService.js';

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

export const notifyServiceRequestReceived = async (serviceRequest) => {
  const admins = await getAdminUsers();
  await notificationService.createMany(
    admins.map(({ _id }) => _id),
    {
      type: 'service_request_received',
      title: 'New paid service request',
      message: `${serviceRequest.serviceName} (${serviceRequest.reference}) is waiting for assignment.`,
      data: {
        serviceRequestId: String(serviceRequest._id),
        reference: serviceRequest.reference,
      },
      link: '/school/service-requests',
    },
  );

  const brand = await getBrand();
  await emailService.adminServiceRequestReceived({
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
  });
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
  const email = getBrand().then((brand) => emailService.serviceRequestAssigned({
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
    }));
  await Promise.all([notification, email]);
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
  await emailService.adminServiceWorkSubmitted({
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
  });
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
  await emailService.adminServiceRequestFeedback({
    brand,
    serviceName: serviceRequest.serviceName,
    reference: serviceRequest.reference,
    feedbackType: feedback.type,
    message: feedback.message,
    attachments: feedback.attachments,
    reviewUrl: getAdminServiceRequestsUrl(),
  });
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
  const email = getBrand().then((brand) => emailService.serviceRequestRedoAssigned({
      to: assignee.email,
      brand,
      name: assignee.name,
      serviceName: serviceRequest.serviceName,
      reference: serviceRequest.reference,
      feedbackMessage: instructions,
      workUrl,
    }));
  await Promise.all([notification, email]);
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
  const email = getBrand().then((brand) => emailService.serviceRequestRevisionRequested({
      to: assignee.email,
      brand,
      name: assignee.name,
      serviceName: serviceRequest.serviceName,
      reference: serviceRequest.reference,
      message: serviceRequest.review.message,
      workUrl,
    }));
  await Promise.all([notification, email]);
};

export default {
  notifyServiceRequestReceived,
  notifyServiceRequestAssigned,
  notifyServiceRequestWorkSubmitted,
  notifyServiceRequestFeedback,
  notifyServiceRequestRedoAssigned,
  notifyServiceRequestRevisionRequested,
};
