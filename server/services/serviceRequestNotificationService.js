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
    serviceName: serviceRequest.serviceName,
    reference: serviceRequest.reference,
    amountFormatted: formatMoney(serviceRequest.payment.amountMinor, serviceRequest.payment.currency),
    requestUrl: getAdminServiceRequestsUrl(),
  });
};

export const notifyServiceRequestAssigned = async (serviceRequest, assignee) => {
  const workUrl = getStaffRequestsUrl(assignee.role);
  const brand = await getBrand();
  await Promise.all([
    notificationService.createNotification({
      user: assignee._id,
      type: 'service_request_assigned',
      title: 'Service request assigned',
      message: `${serviceRequest.serviceName} (${serviceRequest.reference}) has been assigned to you.`,
      data: {
        serviceRequestId: String(serviceRequest._id),
        reference: serviceRequest.reference,
      },
      link: workUrl,
    }),
    emailService.serviceRequestAssigned({
      to: assignee.email,
      brand,
      name: assignee.name,
      serviceName: serviceRequest.serviceName,
      reference: serviceRequest.reference,
      workUrl,
    }),
  ]);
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
    reviewUrl: getAdminServiceRequestsUrl(),
  });
};

export default {
  notifyServiceRequestReceived,
  notifyServiceRequestAssigned,
  notifyServiceRequestWorkSubmitted,
};
