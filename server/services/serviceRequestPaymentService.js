import env from '../config/env.js';
import { getBrand } from '../config/brand.js';
import { dispatch } from '../utils/dispatcher.js';
import { formatMoney } from '../utils/money.js';
import ServiceRequest from '../models/ServiceRequest.js';
import emailService from './emailService.js';
import { prepareCareerListingAfterPayment } from './careerOpportunityService.js';
import logger from '../utils/logger.js';

const getStatusUrl = (reference) => {
  const url = new URL('/services/track', env.APP_URL);
  url.searchParams.set('reference', reference);
  return url.toString();
};

export const markServiceRequestPaid = async (serviceRequest, { provider, amountMinor, currency, receipt = '' }) => {
  if (
    serviceRequest.payment.provider !== provider
    || Number(serviceRequest.payment.amountMinor) !== Number(amountMinor)
    || serviceRequest.payment.currency !== String(currency || '').toUpperCase()
  ) {
    logger.warn(
      { reference: serviceRequest.reference, provider, amountMinor, currency },
      'Service request payment details did not match',
    );
    return false;
  }

  if (serviceRequest.payment.status === 'paid') {
    if (
      serviceRequest.status === 'submitted'
      && serviceRequest.careerListing?.status === 'not_listed'
    ) {
      await prepareCareerListingAfterPayment(serviceRequest);
    }
    if (receipt && !serviceRequest.payment.receipt) {
      await ServiceRequest.updateOne(
        {
          _id: serviceRequest._id,
          'payment.status': 'paid',
          'payment.receipt': { $in: ['', null] },
        },
        { $set: { 'payment.receipt': String(receipt) } },
      );
    }
    return false;
  }

  const paidAt = new Date();
  const updated = await ServiceRequest.findOneAndUpdate(
    {
      _id: serviceRequest._id,
      'payment.status': { $in: ['pending', 'failed'] },
      'payment.provider': provider,
      'payment.amountMinor': Number(amountMinor),
      'payment.currency': String(currency || '').toUpperCase(),
    },
    {
      $set: {
        'payment.status': 'paid',
        'payment.receipt': String(receipt || ''),
        'payment.failureMessage': '',
        'payment.paidAt': paidAt,
      },
    },
    { new: true, runValidators: true },
  );
  if (!updated) return false;

  if (updated.status === 'pending_payment') {
    updated.status = 'submitted';
    await updated.save();
  }

  await prepareCareerListingAfterPayment(updated);

  const brand = await getBrand();
  dispatch(
    () => emailService.serviceRequestPaymentReceived({
      to: updated.contact.email,
      brand,
      name: updated.contact.name,
      serviceName: updated.serviceName,
      reference: updated.reference,
      amountFormatted: formatMoney(updated.payment.amountMinor, updated.payment.currency),
      statusUrl: getStatusUrl(updated.reference),
    }),
    { occasion: 'serviceRequestPaymentReceived', serviceRequestId: String(updated._id) },
  );
  return true;
};

export const markServiceRequestPaymentFailed = async (serviceRequest, message = '') => {
  const updated = await ServiceRequest.findOneAndUpdate(
    {
      _id: serviceRequest._id,
      'payment.status': 'pending',
    },
    {
      $set: {
        'payment.status': 'failed',
        'payment.failureMessage': String(message || 'Payment was not completed').slice(0, 500),
      },
    },
    { new: true, runValidators: true },
  );
  if (!updated) return false;
  if (updated.status === 'pending_payment') {
    updated.status = 'payment_failed';
    await updated.save();
  }
  return true;
};
