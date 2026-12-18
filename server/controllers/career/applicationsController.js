import { randomBytes } from 'node:crypto';
import env from '../../config/env.js';
import CareerRequest from '../../models/CareerRequest.js';
import PaymentMethod from '../../models/PaymentMethod.js';
import School from '../../models/School.js';
import User from '../../models/User.js';
import ApiError from '../../utils/apiError.js';
import asyncHandler from '../../utils/asyncHandler.js';
import { created, success } from '../../utils/apiResponse.js';
import { buildMeta, getPagination } from '../../utils/pagination.js';
import { PHONE_REGEX } from '../../utils/constants.js';
import { normalizeKenyanPhone } from '../../utils/phone.js';
import mpesaService from '../../services/mpesaService.js';
import paystackService from '../../services/paystackService.js';
import {
  findCareerPaymentAttempt,
  markCareerRequestPaid,
  markCareerRequestPaymentFailed,
} from '../../services/careerRequestPaymentService.js';
import logger from '../../utils/logger.js';
import { signedUrl } from '../../services/uploadService.js';

const isKenya = (country) => ['kenya', 'ke', 'republic of kenya']
  .includes(String(country || '').trim().toLowerCase());

const profileIsComplete = (user) => Boolean(
  user.careerProfile?.country?.trim()
  && user.phone?.trim()
  && user.careerProfile?.fullName?.trim()
  && user.careerProfile?.profession?.trim()
  && user.careerProfile?.skills?.length
  && (user.careerProfile?.cv?.publicId || user.careerProfile?.cv?.url)
  && user.avatarUrl,
);

const toPaymentSnapshot = (payment) => ({
  provider: payment.provider,
  status: payment.status,
  amountMinor: payment.amountMinor,
  currency: payment.currency,
  reference: payment.reference,
  checkoutRequestId: payment.checkoutRequestId || '',
  receipt: payment.receipt || '',
  failureMessage: payment.failureMessage || '',
  paidAt: payment.paidAt || null,
});

const startPayment = async (careerRequest, { email, phone }) => {
  const paymentMethodCode = careerRequest.payment.provider === 'mpesa' ? 'mpesa_stk' : 'paystack';
  const paymentMethod = await PaymentMethod.findOne({
    code: paymentMethodCode,
    isActive: true,
    archivedAt: null,
  }).lean();
  if (!paymentMethod) {
    await markCareerRequestPaymentFailed(
      careerRequest,
      careerRequest.payment.reference,
      'Payment method is not enabled',
    );
    throw ApiError.serviceUnavailable(
      `${careerRequest.payment.provider === 'mpesa' ? 'M-Pesa STK' : 'Paystack'} is not enabled`,
    );
  }

  const reference = careerRequest.payment.reference;
  if (careerRequest.payment.provider === 'mpesa') {
    const normalizedPhone = normalizeKenyanPhone(phone);
    if (!PHONE_REGEX.test(normalizedPhone)) {
      await markCareerRequestPaymentFailed(
        careerRequest,
        reference,
        'Enter a valid Kenyan mobile number for the M-Pesa prompt',
      );
      throw ApiError.badRequest('Enter a valid Kenyan mobile number for the M-Pesa prompt');
    }

    try {
      const result = await mpesaService.stkPush({
        phone: normalizedPhone,
        amountCents: careerRequest.payment.amountMinor,
        accountReference: reference,
        description: 'Career application fee',
      });
      if (!result.success) {
        const message = result.error?.errorMessage || 'M-Pesa payment request failed';
        await markCareerRequestPaymentFailed(careerRequest, reference, message);
        throw ApiError.serviceUnavailable(message);
      }
      if (!result.data?.CheckoutRequestID) {
        await markCareerRequestPaymentFailed(
          careerRequest,
          reference,
          'M-Pesa did not return a checkout request ID',
        );
        throw ApiError.serviceUnavailable('M-Pesa did not return a checkout request ID');
      }

      careerRequest.payment.checkoutRequestId = result.data.CheckoutRequestID;
      await careerRequest.save();
      return {
        reference,
        provider: 'mpesa',
        amountMinor: careerRequest.payment.amountMinor,
        currency: careerRequest.payment.currency,
        checkoutRequestId: careerRequest.payment.checkoutRequestId,
      };
    } catch (error) {
      if (careerRequest.payment.status === 'pending') {
        await markCareerRequestPaymentFailed(careerRequest, reference, error.message);
      }
      throw error;
    }
  }

  if (!env.PAYSTACK_SECRET_KEY) {
    await markCareerRequestPaymentFailed(careerRequest, reference, 'Paystack is not configured');
    throw ApiError.serviceUnavailable('Paystack is not configured');
  }

  try {
    const callbackUrl = new URL('/career/payment/return', env.APP_URL).toString();
    const checkout = await paystackService.initializeTransaction({
      email,
      amountMinor: careerRequest.payment.amountMinor,
      reference,
      callbackUrl,
      metadata: {
        careerRequestId: String(careerRequest._id),
        applicantUserId: String(careerRequest.applicantUser),
      },
    });
    careerRequest.payment.reference = checkout.reference || reference;
    await careerRequest.save();
    return {
      reference: careerRequest.payment.reference,
      provider: 'paystack',
      amountMinor: careerRequest.payment.amountMinor,
      currency: careerRequest.payment.currency,
      authorizationUrl: checkout.authorization_url,
    };
  } catch (error) {
    if (careerRequest.payment.status === 'pending') {
      await markCareerRequestPaymentFailed(careerRequest, reference, error.message);
    }
    throw error;
  }
};

export const getCareerSettings = asyncHandler(async (req, res) => {
  const school = await School.findOne()
    .select('careerApplicationFeeKes serviceExchangeRateUsdToKes')
    .lean();
  if (!school) throw ApiError.notFound('School settings not found');
  return success(res, {
    applicationFeeKes: school.careerApplicationFeeKes || 0,
    exchangeRateUsdToKes: school.serviceExchangeRateUsdToKes || 0,
  });
});

export const getCareerApplications = asyncHandler(async (req, res) => {
  const { page, limit, skip } = getPagination(req.query);
  const filter = { applicantUser: req.user.id };
  const [items, total] = await Promise.all([
    CareerRequest.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
    CareerRequest.countDocuments(filter),
  ]);
  return success(res, { items, meta: buildMeta(total, page, limit) });
});

export const createCareerApplication = asyncHandler(async (req, res) => {
  const existingApplication = await CareerRequest.findOne({
    applicantUser: req.user.id,
  }).select('_id').lean();
  if (existingApplication) {
    throw ApiError.conflict(
      'You already have a career application. Retry its payment or wait for the admin decision.',
    );
  }

  const [user, school] = await Promise.all([
    User.findById(req.user.id).select('email phone avatarUrl careerProfile'),
    School.findOne().select('careerApplicationFeeKes serviceExchangeRateUsdToKes').lean(),
  ]);
  if (!user) throw ApiError.notFound('Career account not found');
  if (!profileIsComplete(user)) {
    throw ApiError.badRequest('Complete your profile before submitting an application');
  }
  if (!school || !Number.isSafeInteger(school.careerApplicationFeeKes) || school.careerApplicationFeeKes < 1) {
    throw ApiError.serviceUnavailable('The career application fee has not been configured');
  }

  const country = user.careerProfile.country;
  const kenyanApplicant = isKenya(country);
  const provider = kenyanApplicant ? 'mpesa' : 'paystack';
  const feeKes = school.careerApplicationFeeKes;
  const exchangeRate = kenyanApplicant ? null : Number(school.serviceExchangeRateUsdToKes || 0);
  if (!kenyanApplicant && (!Number.isFinite(exchangeRate) || exchangeRate <= 0)) {
    throw ApiError.serviceUnavailable('The KES-per-USD service exchange rate has not been configured');
  }
  const amountMinor = kenyanApplicant
    ? feeKes * 100
    : Math.round((feeKes / exchangeRate) * 100);
  if (!Number.isSafeInteger(amountMinor) || amountMinor < 1) {
    throw ApiError.badRequest('The converted application fee is invalid');
  }

  const message = String(req.body.message || '').trim();
  if (message.length > 4000) throw ApiError.badRequest('Application message must be at most 4000 characters');
  const reference = `CAR-${randomBytes(12).toString('hex').toUpperCase()}`;
  let careerRequest;
  try {
    careerRequest = await CareerRequest.create({
      reference,
      applicantUser: user._id,
      applicant: {
        name: user.careerProfile.fullName,
        email: user.email,
        phone: user.phone,
        country,
        profession: user.careerProfile.profession,
        skills: user.careerProfile.skills,
        cv: {
          url: user.careerProfile.cv.publicId
            ? signedUrl(user.careerProfile.cv.publicId, { resourceType: 'raw' })
            : user.careerProfile.cv.url,
          filename: user.careerProfile.cv.filename,
          publicId: user.careerProfile.cv.publicId,
        },
        avatarUrl: user.avatarUrl,
        links: user.careerProfile.links,
      },
      application: { message },
      fee: { amountKes: feeKes, exchangeRateUsdToKes: exchangeRate },
      payment: {
        provider,
        status: 'pending',
        amountMinor,
        currency: kenyanApplicant ? 'KES' : 'USD',
        reference,
      },
      status: 'payment_pending',
    });
  } catch (error) {
    if (error?.code === 11000) {
      throw ApiError.conflict(
        'You already have a career application. Retry its payment or wait for the admin decision.',
      );
    }
    throw error;
  }

  const checkout = await startPayment(careerRequest, { email: user.email, phone: user.phone });
  return created(res, { request: careerRequest, checkout }, 'Application payment started');
});

export const retryCareerApplicationPayment = asyncHandler(async (req, res) => {
  const failedRequest = await CareerRequest.findOne({
    _id: req.params.requestId,
    applicantUser: req.user.id,
  });
  if (!failedRequest) throw ApiError.notFound('Career application not found');
  if (failedRequest.payment.status !== 'failed' || failedRequest.status !== 'payment_failed') {
    throw ApiError.badRequest('Only failed application payments can be retried');
  }

  const reference = `CAR-${randomBytes(12).toString('hex').toUpperCase()}`;
  const careerRequest = await CareerRequest.findOneAndUpdate(
    {
      _id: failedRequest._id,
      applicantUser: req.user.id,
      'payment.status': 'failed',
      status: 'payment_failed',
    },
    {
      $push: { 'payment.attempts': toPaymentSnapshot(failedRequest.payment) },
      $set: {
        'payment.status': 'pending',
        'payment.reference': reference,
        'payment.checkoutRequestId': '',
        'payment.receipt': '',
        'payment.failureMessage': '',
        'payment.paidAt': null,
        status: 'payment_pending',
      },
    },
    { new: true, runValidators: true },
  );
  if (!careerRequest) {
    throw ApiError.conflict('This payment is already being retried or is no longer retryable');
  }

  const user = await User.findById(req.user.id).select('email phone');
  if (!user) throw ApiError.notFound('Career account not found');
  const checkout = await startPayment(careerRequest, { email: user.email, phone: user.phone });
  return success(res, { request: careerRequest, checkout }, 'Application payment retry started');
});

export const verifyCareerApplicationPayment = asyncHandler(async (req, res) => {
  const reference = String(req.body.reference || '').trim();
  if (!reference) throw ApiError.badRequest('Payment reference is required');
  const careerRequest = await CareerRequest.findOne({
    applicantUser: req.user.id,
    $or: [
      { 'payment.reference': reference },
      { 'payment.attempts.reference': reference },
    ],
  });
  if (!careerRequest) throw ApiError.notFound('Career application payment not found');
  const attempt = findCareerPaymentAttempt(careerRequest, reference);
  if (!attempt) throw ApiError.notFound('Career payment attempt not found');

  if (attempt.provider === 'paystack') {
    const transaction = await paystackService.verifyTransaction(reference);
    if (transaction.status === 'success') {
      await markCareerRequestPaid(careerRequest, {
        reference,
        provider: 'paystack',
        amountMinor: transaction.amount,
        currency: transaction.currency,
        receipt: transaction.reference,
      });
    } else if (['failed', 'abandoned'].includes(transaction.status)) {
      await markCareerRequestPaymentFailed(
        careerRequest,
        reference,
        transaction.gateway_response || transaction.status,
      );
    }
  } else if (attempt.checkoutRequestId) {
    const result = await mpesaService.queryStatus(attempt.checkoutRequestId);
    if (!result.success) {
      logger.warn({ reference, error: result.error }, 'Unable to verify pending career M-Pesa payment');
    } else if (Number(result.data?.ResultCode) === 0) {
      await markCareerRequestPaid(careerRequest, {
        reference,
        provider: 'mpesa',
        amountMinor: attempt.amountMinor,
        currency: attempt.currency,
        receipt: result.data.MpesaReceiptNumber
          || result.data.MpesaReceiptNo
          || result.data.ReceiptNo
          || '',
      });
    } else if (result.data?.ResultCode !== undefined) {
      await markCareerRequestPaymentFailed(careerRequest, reference, result.data.ResultDesc);
    }
  }

  const updated = await CareerRequest.findById(careerRequest._id).lean();
  return success(res, updated, 'Payment status verified');
});

export default {
  getCareerSettings,
  getCareerApplications,
  createCareerApplication,
  retryCareerApplicationPayment,
  verifyCareerApplicationPayment,
};
