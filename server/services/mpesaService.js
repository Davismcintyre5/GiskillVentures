import axios from 'axios';
import env from '../config/env.js';
import logger from '../utils/logger.js';

const BASE_URL = env.MPESA_BASE_URL;
const ACCOUNT_REFERENCE_MAX_LENGTH = 12;
const TRANSACTION_DESC_MAX_LENGTH = 13;

const alphanumeric = (value) => String(value ?? '').replace(/[^a-z0-9]/gi, '');

export const formatAccountReference = (value) =>
  alphanumeric(value).slice(-ACCOUNT_REFERENCE_MAX_LENGTH) || 'Payment';

export const formatTransactionDesc = (value) =>
  alphanumeric(value).slice(0, TRANSACTION_DESC_MAX_LENGTH) || 'Payment';

let cachedToken = null;
let cachedTokenExpiresAt = 0;

const getAccessToken = async () => {
  if (cachedToken && Date.now() < cachedTokenExpiresAt) return cachedToken;

  const auth = Buffer.from(`${env.MPESA_CONSUMER_KEY}:${env.MPESA_CONSUMER_SECRET}`).toString('base64');
  const { data } = await axios.get(`${BASE_URL}/oauth/v1/generate?grant_type=client_credentials`, {
    headers: { Authorization: `Basic ${auth}` },
  });

  cachedToken = data.access_token;
  cachedTokenExpiresAt = Date.now() + (data.expires_in - 60) * 1000;
  return cachedToken;
};

const timestamp = () => {
  const d = new Date();
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}${pad(d.getHours())}${pad(d.getMinutes())}${pad(d.getSeconds())}`;
};

export const stkPush = async ({ phone, amountCents, accountReference, description, callbackUrl }) => {
  const token = await getAccessToken();
  const ts = timestamp();
  
  const password = Buffer.from(`${env.MPESA_SHORTCODE}${env.MPESA_PASSKEY}${ts}`).toString('base64');
  
  const isBuyGoods = env.MPESA_TRANSACTION_TYPE === 'CustomerBuyGoodsOnline';
  const partyB = isBuyGoods ? env.MPESA_TILL_NUMBER : env.MPESA_SHORTCODE;

  const payload = {
    BusinessShortCode: env.MPESA_SHORTCODE,
    Password: password,
    Timestamp: ts,
    TransactionType: env.MPESA_TRANSACTION_TYPE,
    Amount: Math.round(amountCents / 100),
    PartyA: phone,
    PartyB: partyB,
    PhoneNumber: phone,
    CallBackURL: callbackUrl || env.MPESA_CALLBACK_URL,
    AccountReference: formatAccountReference(accountReference),
    TransactionDesc: formatTransactionDesc(description),
  };

  try {
    const { data } = await axios.post(`${BASE_URL}/mpesa/stkpush/v1/processrequest`, payload, {
      headers: { Authorization: `Bearer ${token}` },
    });
    logger.info({ checkoutRequestId: data.CheckoutRequestID }, 'STK push initiated');
    return { success: true, data };
  } catch (err) {
    logger.error({ err: err.response?.data || err.message }, 'STK push failed');
    return { success: false, error: err.response?.data || err.message };
  }
};

export const queryStatus = async (checkoutRequestId) => {
  const token = await getAccessToken();
  const ts = timestamp();
  const password = Buffer.from(`${env.MPESA_SHORTCODE}${env.MPESA_PASSKEY}${ts}`).toString('base64');

  try {
    const { data } = await axios.post(
      `${BASE_URL}/mpesa/stkpushquery/v1/query`,
      {
        BusinessShortCode: env.MPESA_SHORTCODE,
        Password: password,
        Timestamp: ts,
        CheckoutRequestID: checkoutRequestId,
      },
      { headers: { Authorization: `Bearer ${token}` } },
    );
    return { success: true, data };
  } catch (err) {
    logger.error({ err: err.response?.data || err.message }, 'STK query failed');
    return { success: false, error: err.response?.data || err.message };
  }
};

export const parseCallback = (body) => {
  const cb = body?.Body?.stkCallback;
  if (!cb) return null;

  return {
    checkoutRequestId: cb.CheckoutRequestID,
    resultCode: cb.ResultCode,
    resultDesc: cb.ResultDesc,
    success: cb.ResultCode === 0,
    amount: cb.CallbackMetadata?.Item?.find((i) => i.Name === 'Amount')?.Value ?? null,
    mpesaReceiptNo: cb.CallbackMetadata?.Item?.find((i) => i.Name === 'MpesaReceiptNumber')?.Value ?? '',
    phone: cb.CallbackMetadata?.Item?.find((i) => i.Name === 'PhoneNumber')?.Value ?? null,
  };
};

export default { stkPush, queryStatus, parseCallback };