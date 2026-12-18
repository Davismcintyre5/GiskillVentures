import env from '../config/env.js';
import { getBrand } from '../config/brand.js';
import User from '../models/User.js';
import emailService from './emailService.js';
import notificationService from './notificationService.js';
import { dispatch } from '../utils/dispatcher.js';
import logger from '../utils/logger.js';

export const notifyCareerPayoutReleased = async ({
  applicantUser,
  serviceRequest,
  amountKes,
  paymentReference,
  paidAt,
}) => {
  try {
    const applicant = await User.findById(applicantUser)
      .select('email name')
      .lean();
    if (!applicant) return;

    await notificationService.createNotification({
      user: applicantUser,
      type: 'career_payout_released',
      title: 'Career payout released',
      message: `Your payout of KSh ${amountKes.toLocaleString('en-KE')} for ${serviceRequest.serviceName} has been released.`,
      data: {
        serviceRequestId: String(serviceRequest._id),
        reference: serviceRequest.reference,
        amountKes,
        paymentReference,
        paidAt,
        status: 'paid',
      },
      link: '/career/payouts',
    });

    const brand = await getBrand();
    dispatch(
      () => emailService.careerPayoutReleased({
        to: applicant.email,
        brand,
        name: applicant.name,
        serviceName: serviceRequest.serviceName,
        amountFormatted: `KSh ${amountKes.toLocaleString('en-KE')}`,
        paymentReference,
        paidAtFormatted: new Intl.DateTimeFormat('en-KE', {
          dateStyle: 'medium',
          timeStyle: 'short',
        }).format(paidAt),
        payoutsUrl: new URL('/career/payouts', env.APP_URL).toString(),
      }),
      {
        occasion: 'careerPayoutReleased',
        serviceRequestId: String(serviceRequest._id),
        applicantUser: String(applicantUser),
      },
    );
  } catch (error) {
    logger.error(
      {
        err: error,
        serviceRequestId: serviceRequest._id,
        applicantUser,
      },
      'Career payout release notifications failed',
    );
  }
};
