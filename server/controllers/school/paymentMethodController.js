import mongoose from 'mongoose';
import PaymentMethod from '../../models/PaymentMethod.js';
import env from '../../config/env.js';
import ApiError from '../../utils/apiError.js';
import asyncHandler from '../../utils/asyncHandler.js';
import { success } from '../../utils/apiResponse.js';

const ONLINE_METHODS = [
  { name: 'Flutterwave', code: 'flutterwave', type: 'card', mode: 'online', details: '', config: {}, isActive: false },
  { name: 'Paystack', code: 'paystack', type: 'card', mode: 'online', details: '', config: {}, isActive: false },
  { name: 'M-Pesa STK Push', code: 'mpesa_stk', type: 'mpesa', mode: 'online', details: '', config: {}, isActive: false },
];

const CONFIG_FIELDS = {
  bank: ['bankName', 'accountName', 'accountNumber', 'branch', 'swiftCode'],
  mpesa: ['collectionType', 'tillNumber', 'businessNumber', 'accountNumber'],
};

const ENVIRONMENT_REQUIREMENTS = {
  flutterwave: {
    environment: env.FLUTTERWAVE_MODE,
    required: [
      ['FLUTTERWAVE_PUBLIC_KEY', env.FLUTTERWAVE_PUBLIC_KEY],
      ['FLUTTERWAVE_SECRET_KEY', env.FLUTTERWAVE_SECRET_KEY],
    ],
  },
  paystack: {
    environment: env.PAYSTACK_MODE,
    required: [
      ['PAYSTACK_PUBLIC_KEY', env.PAYSTACK_PUBLIC_KEY],
      ['PAYSTACK_SECRET_KEY', env.PAYSTACK_SECRET_KEY],
    ],
  },
  mpesa_stk: {
    environment: env.MPESA_ENV,
    required: [
      ['MPESA_CONSUMER_KEY', env.MPESA_CONSUMER_KEY],
      ['MPESA_CONSUMER_SECRET', env.MPESA_CONSUMER_SECRET],
      ['MPESA_SHORTCODE', env.MPESA_SHORTCODE],
      ['MPESA_PASSKEY', env.MPESA_PASSKEY],
      ['MPESA_CALLBACK_URL', env.MPESA_CALLBACK_URL],
    ],
  },
};

const getEnvironmentStatus = (code) => {
  const provider = ENVIRONMENT_REQUIREMENTS[code];
  if (!provider) return null;
  const missingVariables = provider.required
    .filter(([, value]) => !value)
    .map(([name]) => name);

  return {
    environment: provider.environment,
    ready: missingVariables.length === 0,
    missingVariables,
  };
};

const isConfigurationReady = (method) => {
  if (method.mode === 'online') return getEnvironmentStatus(method.code)?.ready ?? true;
  const config = method.config && typeof method.config === 'object' ? method.config : {};

  if (method.code === 'bank') {
    return CONFIG_FIELDS.bank.every((field) => Boolean(config[field]?.trim()));
  }
  if (method.code === 'mpesa') {
    if (config.collectionType === 'buy_goods') return Boolean(config.tillNumber?.trim());
    if (config.collectionType === 'paybill') {
      return Boolean(config.businessNumber?.trim() && config.accountNumber?.trim());
    }
    return false;
  }
  return true;
};

const filterConfig = (method) => {
  const allowedFields = CONFIG_FIELDS[method.code] || [];
  const source = method.config && typeof method.config === 'object' ? method.config : {};
  const config = Object.fromEntries(
    Object.entries(source).filter(([key]) => allowedFields.includes(key)),
  );
  const environmentStatus = getEnvironmentStatus(method.code);
  const name = method.code === 'mpesa'
    ? `M-Pesa${config.collectionType === 'paybill' ? ' Paybill' : config.collectionType === 'buy_goods' ? ' Buy Goods' : ''}`
    : method.name;

  return {
    _id: String(method._id),
    name,
    code: method.code,
    type: method.type,
    mode: method.mode || 'manual',
    config,
    environmentStatus,
    configurationReady: isConfigurationReady(method),
    isActive: Boolean(method.isActive),
  };
};

const getDefaultMethod = (code) => ONLINE_METHODS.find((method) => method.code === code);

const getMethodForUpdate = async (id) => {
  const defaultMethod = getDefaultMethod(id);
  if (!defaultMethod) {
    if (!mongoose.Types.ObjectId.isValid(id)) throw ApiError.notFound('Payment method not found');
    const method = await PaymentMethod.findById(id);
    if (!method) throw ApiError.notFound('Payment method not found');
    method.archivedAt = null;
    return method;
  }

  try {
    return await PaymentMethod.findOneAndUpdate(
      { code: defaultMethod.code },
      {
        $set: { archivedAt: null },
        $setOnInsert: defaultMethod,
      },
      { new: true, upsert: true, runValidators: true, setDefaultsOnInsert: true },
    );
  } catch (error) {
    if (error.code !== 11000) throw error;
    const method = await PaymentMethod.findOne({ code: defaultMethod.code });
    if (!method) throw error;
    method.archivedAt = null;
    await method.save();
    return method;
  }
};

export const listMethods = asyncHandler(async (_req, res) => {
  const methods = await PaymentMethod.find({}).sort({ name: 1 }).lean();
  const presentCodes = new Set(methods.map((method) => method.code));
  const builtInMethods = ONLINE_METHODS
    .filter((method) => !presentCodes.has(method.code))
    .map((method) => ({
      ...method,
      _id: method.code,
      environmentStatus: getEnvironmentStatus(method.code),
      configurationReady: isConfigurationReady(method),
    }));

  const result = methods
    .map(filterConfig)
    .concat(builtInMethods)
    .sort((a, b) => a.name.localeCompare(b.name));

  return success(res, result);
});

export const createMethod = asyncHandler(async (req, res) => {
  const { name, code, type, details } = req.body;

  const existing = await PaymentMethod.findOne({ code });
  if (existing) throw ApiError.conflict('Method code already exists');

  const method = await PaymentMethod.create({
    name, code, type, details, createdBy: req.user.id,
  });
  return success(res, filterConfig(method), 'Payment method created');
});

export const updateMethod = asyncHandler(async (req, res) => {
  const { isActive, config } = req.body;
  if (isActive === undefined && config === undefined) {
    throw ApiError.badRequest('Provide an enabled state or configuration to update');
  }
  if (isActive !== undefined && typeof isActive !== 'boolean') {
    throw ApiError.badRequest('isActive must be a boolean');
  }
  if (config !== undefined && (!config || typeof config !== 'object' || Array.isArray(config))) {
    throw ApiError.badRequest('config must be an object');
  }

  const method = await getMethodForUpdate(req.params.id);
  if (isActive !== undefined) method.isActive = isActive;

  if (config !== undefined) {
    const knownFields = CONFIG_FIELDS[method.code] || [];

    for (const [key, value] of Object.entries(config)) {
      if (!knownFields.includes(key)) throw ApiError.badRequest(`Unsupported ${method.name} configuration field: ${key}`);
      if (typeof value !== 'string' || value.length > 2000) {
        throw ApiError.badRequest(`${key} must be a string no longer than 2000 characters`);
      }
      if (key === 'collectionType' && !['buy_goods', 'paybill'].includes(value)) {
        throw ApiError.badRequest('M-Pesa collection type must be buy_goods or paybill');
      }
      method.config = { ...(method.config || {}), [key]: value.trim() };
    }

    if (method.code === 'mpesa') {
      if (method.config.collectionType === 'buy_goods') {
        delete method.config.businessNumber;
        delete method.config.accountNumber;
      } else if (method.config.collectionType === 'paybill') {
        delete method.config.tillNumber;
      }
    }
  }

  if (isActive === true && !isConfigurationReady(method)) {
    const environmentStatus = getEnvironmentStatus(method.code);
    const message = environmentStatus
      ? 'Configure the required provider environment variables before enabling this method'
      : 'Complete this payment method configuration before enabling it';
    throw ApiError.badRequest(message);
  }

  await method.save();
  return success(res, filterConfig(method), 'Payment method updated');
});

export default { listMethods, createMethod, updateMethod };
