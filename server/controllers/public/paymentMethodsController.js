import PaymentMethod from '../../models/PaymentMethod.js';
import asyncHandler from '../../utils/asyncHandler.js';
import { success } from '../../utils/apiResponse.js';
import { RETIRED_PAYMENT_METHOD_CODES } from '../../utils/constants.js';

const isConfiguredManualMethod = (method) => {
  const config = method.config && typeof method.config === 'object' ? method.config : {};
  if (method.code === 'bank') {
    return ['bankName', 'accountName', 'accountNumber', 'branch', 'swiftCode']
      .every((field) => Boolean(config[field]?.trim()));
  }
  if (method.code === 'mpesa') {
    if (config.collectionType === 'buy_goods') return Boolean(config.tillNumber?.trim());
    return false;
  }
  return true;
};

export const listPublicPaymentMethods = asyncHandler(async (req, res) => {
  const methods = await PaymentMethod.find({ isActive: true, archivedAt: null })
    .select('name code type mode config')
    .sort({ name: 1 })
    .lean();
  const result = methods
    .filter((method) => !RETIRED_PAYMENT_METHOD_CODES.includes(method.code))
    .filter((method) => method.mode === 'online'
      ? ['mpesa_stk', 'paystack'].includes(method.code)
      : isConfiguredManualMethod(method))
    .map((method) => {
      const allowedFields = method.code === 'bank'
        ? ['bankName', 'accountName', 'accountNumber', 'branch', 'swiftCode']
        : method.code === 'mpesa'
          ? ['collectionType', 'tillNumber']
          : [];
      const source = method.config && typeof method.config === 'object' ? method.config : {};
      const name = method.code === 'mpesa'
        ? `M-Pesa${source.collectionType === 'buy_goods' ? ' Buy Goods' : ''}`
        : method.name;
      return {
        _id: method._id,
        name,
        code: method.code,
        type: method.type,
        mode: method.mode || 'manual',
        config: Object.fromEntries(
          Object.entries(source).filter(([key]) => allowedFields.includes(key)),
        ),
      };
    });
  return success(res, result);
});

export default { listPublicPaymentMethods };
