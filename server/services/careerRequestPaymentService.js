import CareerRequest from '../models/CareerRequest.js';
import logger from '../utils/logger.js';
import {
  notifyCareerApplicationPaymentFailed,
  notifyCareerApplicationSubmitted,
} from './careerNotificationService.js';

export const findCareerPaymentAttempt = (careerRequest, reference) => {
  const payment = careerRequest.payment;
  if (payment.reference === reference) return payment;
  return payment.attempts?.find((attempt) => attempt.reference === reference) || null;
};

const paymentSnapshot = (payment) => ({
  provider: payment.provider,
  status: payment.status,
  amountMinor: payment.amountMinor,
  currency: payment.currency,
  reference: payment.reference,
  checkoutRequestId: payment.checkoutRequestId || '',
  receipt: payment.receipt || '',
  failureMessage: payment.failureMessage || '',
  paidAt: payment.paidAt || null,
  createdAt: new Date(),
});

export const markCareerRequestPaid = async (
  careerRequest,
  { reference, provider, amountMinor, currency, receipt = '' },
) => {
  const attempt = findCareerPaymentAttempt(careerRequest, reference);
  const normalizedCurrency = String(currency || '').toUpperCase();
  if (
    !attempt
    || attempt.provider !== provider
    || Number(attempt.amountMinor) !== Number(amountMinor)
    || attempt.currency !== normalizedCurrency
  ) {
    logger.warn(
      { requestId: careerRequest._id, reference, provider, amountMinor, currency },
      'Career request payment details did not match',
    );
    return false;
  }

  if (careerRequest.payment.status === 'paid') return false;

  const now = new Date();
  const update = {
    $set: {
      'payment.provider': provider,
      'payment.status': 'paid',
      'payment.amountMinor': Number(amountMinor),
      'payment.currency': normalizedCurrency,
      'payment.reference': reference,
      'payment.receipt': String(receipt || ''),
      'payment.failureMessage': '',
      'payment.paidAt': now,
      status: 'submitted',
      statusUpdatedAt: now,
      statusUpdatedBy: null,
    },
  };
  if (careerRequest.payment.reference !== reference) {
    update.$push = { 'payment.attempts': paymentSnapshot(careerRequest.payment) };
  }

  const updated = await CareerRequest.findOneAndUpdate(
    {
      _id: careerRequest._id,
      'payment.status': { $in: ['pending', 'failed'] },
      $or: [
        { 'payment.reference': reference },
        { 'payment.attempts.reference': reference },
      ],
    },
    update,
    { new: true, runValidators: true },
  );
  if (updated) {
    await notifyCareerApplicationSubmitted(updated);
  }
  return Boolean(updated);
};

export const markCareerRequestPaymentFailed = async (careerRequest, reference, message = '') => {
  const failureMessage = String(message || 'Payment was not completed').slice(0, 500);
  if (careerRequest.payment.reference !== reference) {
    const updated = await CareerRequest.updateOne(
      {
        _id: careerRequest._id,
        'payment.attempts.reference': reference,
        'payment.attempts.status': { $in: ['pending', 'failed'] },
      },
      {
        $set: {
          'payment.attempts.$[attempt].status': 'failed',
          'payment.attempts.$[attempt].failureMessage': failureMessage,
        },
      },
      { arrayFilters: [{ 'attempt.reference': reference, 'attempt.status': 'pending' }] },
    );
    return updated.modifiedCount > 0;
  }

  const updated = await CareerRequest.findOneAndUpdate(
    {
      _id: careerRequest._id,
      'payment.reference': reference,
      'payment.status': 'pending',
    },
    {
      $set: {
        'payment.status': 'failed',
        'payment.failureMessage': failureMessage,
        status: 'payment_failed',
        statusUpdatedAt: new Date(),
      },
    },
    { new: true, runValidators: true },
  );
  if (updated) {
    await notifyCareerApplicationPaymentFailed(updated);
  }
  return Boolean(updated);
};

export const settleCareerRequestPaystackPayment = async (data) => {
  const careerRequest = await CareerRequest.findOne({
    $or: [
      { 'payment.reference': data.reference },
      { 'payment.attempts.reference': data.reference },
    ],
  });
  if (!careerRequest) return false;
  return markCareerRequestPaid(careerRequest, {
    reference: data.reference,
    provider: 'paystack',
    amountMinor: data.amount,
    currency: data.currency,
    receipt: data.reference,
  });
};

export default {
  findCareerPaymentAttempt,
  markCareerRequestPaid,
  markCareerRequestPaymentFailed,
  settleCareerRequestPaystackPayment,
};
