import { createHmac, timingSafeEqual } from 'node:crypto';
import axios from 'axios';
import env from '../config/env.js';
import ApiError from '../utils/apiError.js';
import logger from '../utils/logger.js';

const API_URL = 'https://api.paystack.co';

const getHeaders = () => {
  if (!env.PAYSTACK_SECRET_KEY) {
    throw ApiError.serviceUnavailable('Paystack is not configured');
  }
  return { Authorization: `Bearer ${env.PAYSTACK_SECRET_KEY}` };
};

export const initializeTransaction = async ({
  email,
  amountMinor,
  reference,
  metadata,
  callbackUrl,
}) => {
  try {
    const { data } = await axios.post(
      `${API_URL}/transaction/initialize`,
      {
        email,
        amount: amountMinor,
        currency: 'USD',
        reference,
        callback_url: callbackUrl || env.PAYSTACK_CALLBACK_URL || undefined,
        metadata,
      },
      { headers: getHeaders() },
    );

    if (!data?.status || !data.data?.authorization_url) {
      throw ApiError.serviceUnavailable('Paystack did not return a checkout URL');
    }

    return data.data;
  } catch (error) {
    if (error instanceof ApiError) throw error;
    logger.error({ err: error.response?.data || error.message }, 'Paystack transaction initialization failed');
    throw ApiError.serviceUnavailable('Unable to start Paystack checkout');
  }
};

export const verifyTransaction = async (reference) => {
  try {
    const { data } = await axios.get(
      `${API_URL}/transaction/verify/${encodeURIComponent(reference)}`,
      { headers: getHeaders() },
    );

    if (!data?.status || !data.data) {
      throw ApiError.serviceUnavailable('Paystack did not return transaction status');
    }

    return data.data;
  } catch (error) {
    if (error instanceof ApiError) throw error;
    logger.error({ err: error.response?.data || error.message }, 'Paystack transaction verification failed');
    throw ApiError.serviceUnavailable('Unable to verify Paystack payment');
  }
};

export const verifyWebhookSignature = (rawBody, signature) => {
  if (!env.PAYSTACK_SECRET_KEY || typeof rawBody !== 'string' || typeof signature !== 'string') {
    return false;
  }

  const expected = createHmac('sha512', env.PAYSTACK_SECRET_KEY).update(rawBody).digest();
  const provided = Buffer.from(signature, 'hex');
  return provided.length === expected.length && timingSafeEqual(provided, expected);
};

export default { initializeTransaction, verifyTransaction, verifyWebhookSignature };
