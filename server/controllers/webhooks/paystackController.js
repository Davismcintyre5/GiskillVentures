import asyncHandler from '../../utils/asyncHandler.js';
import { success } from '../../utils/apiResponse.js';
import ApiError from '../../utils/apiError.js';
import logger from '../../utils/logger.js';
import paystackService from '../../services/paystackService.js';
import { settlePaystackWebhookPayment } from '../public/servicesController.js';

export const handlePaystackWebhook = asyncHandler(async (req, res) => {
  const signature = req.headers['x-paystack-signature'];
  if (!paystackService.verifyWebhookSignature(req.rawBody, signature)) {
    throw ApiError.unauthorized('Invalid Paystack webhook signature');
  }

  const event = req.body;
  if (event?.event !== 'charge.success' || !event.data?.reference) {
    return success(res, null, 'Event ignored');
  }

  const settled = await settlePaystackWebhookPayment(event.data);
  if (!settled) {
    logger.warn({ reference: event.data.reference }, 'Paystack webhook was not applied');
  }
  return success(res, null, 'Webhook received');
});

export default { handlePaystackWebhook };
