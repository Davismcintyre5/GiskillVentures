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
import mpesaService from '../../services/mpesaService.js';
import paystackService from '../../services/paystackService.js';
import {
  markServiceRequestPaid,
  markServiceRequestPaymentFailed,
} from '../../services/serviceRequestPaymentService.js';
import logger from '../../utils/logger.js';

const isKenya = (country) => ['ke', 'kenya', 'republic of kenya']
  .includes(String(country || '').trim().toLowerCase());

const toPublicStatus = (serviceRequest) => ({
  reference: serviceRequest.reference,
  serviceName: serviceRequest.serviceName,
  status: serviceRequest.status,
  payment: {
    provider: serviceRequest.payment.provider,
    status: serviceRequest.payment.status,
    amountMinor: serviceRequest.payment.amountMinor,
    currency: serviceRequest.payment.currency,
    receipt: serviceRequest.payment.receipt,
    failureMessage: serviceRequest.payment.failureMessage,
  },
  createdAt: serviceRequest.createdAt,
  ...(serviceRequest.status === 'completed'
    ? {
      submission: serviceRequest.submission,
      deliveredAt: serviceRequest.deliveredAt,
    }
    : {}),
});

export const listPublicServices = asyncHandler(async (_req, res) => {
  const [items, school] = await Promise.all([
    Service.find({ isActive: true }).select('name description scope priceUsdCents').sort({ name: 1 }).lean(),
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
  } = req.body;

  if (!mongoose.Types.ObjectId.isValid(serviceId)) throw ApiError.notFound('Service is unavailable');
  const service = await Service.findOne({ _id: serviceId, isActive: true }).lean();
  if (!service) throw ApiError.notFound('Service is unavailable');

  const normalizedEmail = String(email || '').trim().toLowerCase();
  const normalizedName = String(name || '').trim();
  const normalizedCountry = String(country || '').trim();
  const isKenyanRequest = isKenya(normalizedCountry);
  const provider = isKenyanRequest ? 'mpesa' : 'paystack';
  const school = isKenyanRequest
    ? await School.findOne().select('serviceExchangeRateUsdToKes').lean()
    : null;

  let amountMinor = service.priceUsdCents;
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
    const amountKes = Math.round((service.priceUsdCents / 100) * exchangeRateUsdToKes);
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
  const serviceRequest = await ServiceRequest.create({
    reference,
    service: service._id,
    serviceName: service.name,
    serviceScope: service.scope,
    servicePriceUsdCents: service.priceUsdCents,
    exchangeRateUsdToKes,
    contact: {
      name: normalizedName,
      email: normalizedEmail,
      phone: normalizedPhone,
      country: normalizedCountry,
    },
    details: String(details || '').trim(),
    payment: {
      provider,
      amountMinor,
      currency,
      reference,
    },
  });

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

export const settlePaystackWebhookPayment = async (data) => {
  const serviceRequest = await ServiceRequest.findOne({ 'payment.reference': data.reference });
  if (!serviceRequest) {
    logger.warn({ reference: data.reference }, 'Paystack webhook did not match a service request');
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
  settlePaystackWebhookPayment,
};
