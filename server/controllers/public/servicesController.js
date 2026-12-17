import { randomBytes } from 'node:crypto';
import mongoose from 'mongoose';
import Service from '../../models/Service.js';
import ServiceRequest from '../../models/ServiceRequest.js';
import PaymentMethod from '../../models/PaymentMethod.js';
import School from '../../models/School.js';
import env from '../../config/env.js';
import ApiError from '../../utils/apiError.js';
import asyncHandler from '../../utils/asyncHandler.js';
import { success, created } from '../../utils/apiResponse.js';
import { PHONE_REGEX } from '../../utils/constants.js';
import { normalizeKenyanPhone } from '../../utils/phone.js';
import { dispatch } from '../../utils/dispatcher.js';
import mpesaService from '../../services/mpesaService.js';
import paystackService from '../../services/paystackService.js';
import {
  markServiceRequestPaid,
  markServiceRequestPaymentFailed,
} from '../../services/serviceRequestPaymentService.js';
import {
  deleteServiceRequestFiles,
  uploadServiceRequestFile,
} from '../../services/serviceRequestFileService.js';
import { notifyServiceRequestFeedback } from '../../services/serviceRequestNotificationService.js';
import logger from '../../utils/logger.js';

const isKenya = (country) => ['ke', 'kenya', 'republic of kenya']
  .includes(String(country || '').trim().toLowerCase());

const toPublicStatus = (serviceRequest) => ({
  reference: serviceRequest.reference,
  serviceName: serviceRequest.serviceName,
  status: serviceRequest.status,
  details: serviceRequest.details,
  requestUrl: serviceRequest.requestUrl,
  requestAttachments: (serviceRequest.requestAttachments || []).map(({ url, filename }) => ({ url, filename })),
  feedback: (serviceRequest.feedback || []).map((item) => ({
    _id: item._id,
    type: item.type,
    message: item.message,
    attachments: (item.attachments || []).map(({ url, filename }) => ({ url, filename })),
    status: item.status,
    adminResponse: item.adminResponse,
    submittedAt: item.submittedAt,
    reviewedAt: item.reviewedAt,
  })),
  payment: {
    provider: serviceRequest.payment.provider,
    status: serviceRequest.payment.status,
    amountMinor: serviceRequest.payment.amountMinor,
    currency: serviceRequest.payment.currency,
    receipt: serviceRequest.payment.receipt,
    failureMessage: serviceRequest.payment.failureMessage,
  },
  createdAt: serviceRequest.createdAt,
  ...(serviceRequest.deliveredAt
    ? {
      submission: serviceRequest.submission,
      review: {
        decision: serviceRequest.review?.decision,
        message: serviceRequest.review?.message,
        reviewedAt: serviceRequest.review?.reviewedAt,
      },
      deliveredAt: serviceRequest.deliveredAt,
    }
    : {}),
});

export const listPublicServices = asyncHandler(async (_req, res) => {
  const [items, school] = await Promise.all([
    Service.find({ isActive: true })
      .select('name description scope priceUsdCents pricingType estimatedHours')
      .sort({ name: 1 })
      .lean(),
    School.findOne().select('serviceExchangeRateUsdToKes').lean(),
  ]);

  return success(res, {
    items,
    exchangeRateUsdToKes: school?.serviceExchangeRateUsdToKes || 0,
  }, 'OK');
});

export const createPublicServiceRequest = asyncHandler(async (req, res) => {
  const {
    serviceId,
    name,
    email,
    phone = '',
    country,
    details,
    requestUrl = '',
  } = req.body;

  if (!mongoose.Types.ObjectId.isValid(serviceId)) throw ApiError.notFound('Service is unavailable');
  const service = await Service.findOne({ _id: serviceId, isActive: true }).lean();
  if (!service) throw ApiError.notFound('Service is unavailable');

  const normalizedEmail = String(email || '').trim().toLowerCase();
  const normalizedName = String(name || '').trim();
  const normalizedCountry = String(country || '').trim();
  const normalizedRequestUrl = String(requestUrl || '').trim();
  if (normalizedRequestUrl) {
    try {
      if (new URL(normalizedRequestUrl).protocol !== 'https:') throw new Error('insecure');
    } catch {
      throw ApiError.badRequest('Request link must be a valid HTTPS URL');
    }
  }
  const pricingType = service.pricingType || 'one_time';
  const estimatedHours = pricingType === 'hourly' ? Number(service.estimatedHours) : null;
  if (pricingType === 'hourly' && (!Number.isFinite(estimatedHours) || estimatedHours < 0.25)) {
    throw ApiError.serviceUnavailable('The hourly service estimate has not been configured');
  }
  const serviceTotalUsdCents = pricingType === 'hourly'
    ? Math.round(service.priceUsdCents * estimatedHours)
    : service.priceUsdCents;
  const isKenyanRequest = isKenya(normalizedCountry);
  const provider = isKenyanRequest ? 'mpesa' : 'paystack';
  const school = isKenyanRequest
    ? await School.findOne().select('serviceExchangeRateUsdToKes').lean()
    : null;

  let amountMinor = serviceTotalUsdCents;
  let currency = 'USD';
  let normalizedPhone = '';
  let exchangeRateUsdToKes = null;

  if (isKenyanRequest) {
    normalizedPhone = normalizeKenyanPhone(phone);
    if (!PHONE_REGEX.test(normalizedPhone)) {
      throw ApiError.badRequest('Enter a valid Kenyan mobile number for the M-Pesa prompt');
    }
    exchangeRateUsdToKes = Number(school?.serviceExchangeRateUsdToKes || 0);
    if (!Number.isFinite(exchangeRateUsdToKes) || exchangeRateUsdToKes <= 0) {
      throw ApiError.serviceUnavailable('The KES-per-USD service exchange rate has not been configured');
    }
    const amountKes = Math.round((serviceTotalUsdCents / 100) * exchangeRateUsdToKes);
    if (amountKes < 1) throw ApiError.badRequest('Converted M-Pesa amount must be at least KES 1');
    amountMinor = amountKes * 100;
    currency = 'KES';
  }

  const paymentMethodCode = provider === 'mpesa' ? 'mpesa_stk' : 'paystack';
  const paymentMethod = await PaymentMethod.findOne({
    code: paymentMethodCode,
    isActive: true,
    archivedAt: null,
  }).lean();
  if (!paymentMethod) {
    throw ApiError.serviceUnavailable(`${provider === 'mpesa' ? 'M-Pesa STK' : 'Paystack'} is not enabled`);
  }

  if (provider === 'paystack' && (!env.PAYSTACK_SECRET_KEY || !env.PAYSTACK_CALLBACK_URL)) {
    throw ApiError.serviceUnavailable('Paystack checkout is not fully configured');
  }

  const reference = `SVC-${randomBytes(12).toString('hex').toUpperCase()}`;
  const uploadedFiles = [];
  try {
    for (const file of req.files || []) {
      uploadedFiles.push(await uploadServiceRequestFile(file, `service-requests/${reference}/request`));
    }
  } catch (error) {
    await deleteServiceRequestFiles(uploadedFiles);
    throw error;
  }

  let serviceRequest;
  try {
    serviceRequest = await ServiceRequest.create({
      reference,
      service: service._id,
      serviceName: service.name,
      serviceScope: service.scope,
      servicePriceUsdCents: service.priceUsdCents,
      pricingType,
      estimatedHours,
      exchangeRateUsdToKes,
      contact: {
        name: normalizedName,
        email: normalizedEmail,
        phone: normalizedPhone,
        country: normalizedCountry,
      },
      details: String(details || '').trim(),
      requestUrl: normalizedRequestUrl,
      requestAttachments: uploadedFiles.map(({ url, filename }) => ({ url, filename })),
      payment: {
        provider,
        amountMinor,
        currency,
        reference,
      },
    });
  } catch (error) {
    await deleteServiceRequestFiles(uploadedFiles);
    throw error;
  }

  if (provider === 'mpesa') {
    try {
      const result = await mpesaService.stkPush({
        phone: normalizedPhone,
        amountCents: amountMinor,
        accountReference: reference,
        description: `Service ${service.name}`,
      });

      if (!result.success) {
        await markServiceRequestPaymentFailed(
          serviceRequest,
          result.error?.errorMessage || 'M-Pesa payment request failed',
        );
        throw ApiError.serviceUnavailable(result.error?.errorMessage || 'M-Pesa payment request failed');
      }

      serviceRequest.payment.checkoutRequestId = result.data.CheckoutRequestID;
      await serviceRequest.save();
    } catch (error) {
      if (serviceRequest.payment.status === 'pending') {
        await markServiceRequestPaymentFailed(serviceRequest, error.message);
      }
      throw error;
    }

    return created(res, {
      reference,
      paymentProvider: provider,
      amountMinor,
      currency,
      checkoutRequestId: serviceRequest.payment.checkoutRequestId,
      serviceName: service.name,
    }, 'M-Pesa payment prompt sent');
  }

  try {
    const checkout = await paystackService.initializeTransaction({
      email: normalizedEmail,
      amountMinor,
      reference,
      metadata: {
        serviceRequestId: String(serviceRequest._id),
        serviceName: service.name,
      },
    });

    serviceRequest.payment.reference = checkout.reference || reference;
    await serviceRequest.save();

    return created(res, {
      reference,
      paymentProvider: provider,
      amountMinor,
      currency,
      authorizationUrl: checkout.authorization_url,
      serviceName: service.name,
    }, 'Paystack checkout created');
  } catch (error) {
    if (serviceRequest.payment.status === 'pending') {
      await markServiceRequestPaymentFailed(serviceRequest, error.message);
    }
    throw error;
  }
});

export const getPublicServiceRequestStatus = asyncHandler(async (req, res) => {
  const reference = String(req.body.reference || '').trim().toUpperCase();
  const email = String(req.body.email || '').trim().toLowerCase();
  const serviceRequest = await ServiceRequest.findOne({
    $or: [{ reference }, { 'payment.reference': reference }],
    'contact.email': email,
  }).lean();

  if (!serviceRequest) throw ApiError.notFound('Service request not found');
  return success(res, toPublicStatus(serviceRequest), 'OK');
});

export const verifyPublicServicePayment = asyncHandler(async (req, res) => {
  const reference = String(req.body.reference || '').trim().toUpperCase();
  const email = String(req.body.email || '').trim().toLowerCase();
  const serviceRequest = await ServiceRequest.findOne({
    $or: [{ reference }, { 'payment.reference': reference }],
    'contact.email': email,
  });

  if (!serviceRequest) throw ApiError.notFound('Service request not found');
  if (serviceRequest.payment.status !== 'paid') {
    if (serviceRequest.payment.provider === 'paystack') {
      const transaction = await paystackService.verifyTransaction(serviceRequest.payment.reference);
      if (transaction.status === 'success') {
        await markServiceRequestPaid(serviceRequest, {
          provider: 'paystack',
          amountMinor: transaction.amount,
          currency: transaction.currency,
          receipt: transaction.reference,
        });
      } else if (['failed', 'abandoned'].includes(transaction.status)) {
        await markServiceRequestPaymentFailed(serviceRequest, transaction.gateway_response || transaction.status);
      }
    } else if (serviceRequest.payment.provider === 'mpesa' && serviceRequest.payment.checkoutRequestId) {
      const status = await mpesaService.queryStatus(serviceRequest.payment.checkoutRequestId);
      if (!status.success) {
        logger.warn(
          { reference, error: status.error },
          'Unable to verify pending M-Pesa service payment',
        );
      } else if (Number(status.data?.ResultCode) === 0) {
        await markServiceRequestPaid(serviceRequest, {
          provider: 'mpesa',
          amountMinor: serviceRequest.payment.amountMinor,
          currency: serviceRequest.payment.currency,
          receipt: status.data.MpesaReceiptNumber
            || status.data.MpesaReceiptNo
            || status.data.ReceiptNo
            || '',
        });
      }
    }
  }

  const updated = await ServiceRequest.findById(serviceRequest._id).lean();
  return success(res, toPublicStatus(updated), 'Payment status verified');
});

export const submitPublicServiceFeedback = asyncHandler(async (req, res) => {
  const reference = String(req.params.reference || '').trim().toUpperCase();
  const email = String(req.body.email || '').trim().toLowerCase();
  const serviceRequest = await ServiceRequest.findOne({
    reference,
    'contact.email': email,
  });

  if (!serviceRequest) throw ApiError.notFound('Service request not found');
  if (serviceRequest.status !== 'completed' || serviceRequest.payment.status !== 'paid') {
    throw ApiError.badRequest('Feedback can only be submitted after the service has been delivered');
  }
  if (serviceRequest.feedback.length >= 20) {
    throw ApiError.conflict('This service request has reached its feedback limit');
  }

  const type = String(req.body.type || '');
  const message = String(req.body.message || '').trim();
  if (!['review', 'complaint', 'redo'].includes(type)) {
    throw ApiError.badRequest('Choose a review, complaint, or redo request');
  }
  if (message.length < 3 || message.length > 4000) {
    throw ApiError.badRequest('Explain your feedback in 3 to 4000 characters');
  }
  if (type === 'review' && serviceRequest.feedback.some((item) => item.type === 'review')) {
    throw ApiError.conflict('A review has already been submitted for this service');
  }

  const uploadedFiles = [];
  try {
    for (const file of req.files || []) {
      uploadedFiles.push(
        await uploadServiceRequestFile(file, `service-requests/${reference}/feedback`),
      );
    }

    serviceRequest.feedback.push({
      type,
      message,
      attachments: uploadedFiles.map(({ url, filename }) => ({ url, filename })),
      submittedAt: new Date(),
    });
    await serviceRequest.save();
  } catch (error) {
    await deleteServiceRequestFiles(uploadedFiles);
    throw error;
  }

  const feedback = serviceRequest.feedback[serviceRequest.feedback.length - 1];
  const feedbackData = {
    _id: feedback._id,
    type: feedback.type,
    message: feedback.message,
    attachments: feedback.attachments,
    status: feedback.status,
    adminResponse: feedback.adminResponse,
    submittedAt: feedback.submittedAt,
    reviewedAt: feedback.reviewedAt,
  };
  dispatch(
    () => notifyServiceRequestFeedback(serviceRequest, feedbackData),
    { occasion: 'serviceRequestFeedbackSubmitted', serviceRequestId: String(serviceRequest._id) },
  );
  return created(res, toPublicStatus(serviceRequest), 'Feedback submitted');
});

export const settlePaystackWebhookPayment = async (data, { quiet = false } = {}) => {
  const serviceRequest = await ServiceRequest.findOne({ 'payment.reference': data.reference });
  if (!serviceRequest) {
    if (!quiet) {
      logger.warn({ reference: data.reference }, 'Paystack webhook did not match a service request');
    }
    return false;
  }

  return markServiceRequestPaid(serviceRequest, {
    provider: 'paystack',
    amountMinor: data.amount,
    currency: data.currency,
    receipt: data.reference,
  });
};

export default {
  listPublicServices,
  createPublicServiceRequest,
  getPublicServiceRequestStatus,
  verifyPublicServicePayment,
  submitPublicServiceFeedback,
  settlePaystackWebhookPayment,
};
