import asyncHandler from '../../utils/asyncHandler.js';
import { success } from '../../utils/apiResponse.js';
import ApiError from '../../utils/apiError.js';
import logger from '../../utils/logger.js';
import paystackService from '../../services/paystackService.js';
import { settlePaystackWebhookPayment } from '../public/servicesController.js';
import { settleCareerRequestPaystackPayment } from '../../services/careerRequestPaymentService.js';
import { settlePaystackSponsorship } from '../public/sponsorshipsController.js';

export const handlePaystackWebhook = asyncHandler(async (req, res) => {
  const signature = req.headers['x-paystack-signature'];
  if (!paystackService.verifyWebhookSignature(req.rawBody, signature)) {
    throw ApiError.unauthorized('Invalid Paystack webhook signature');
  }

  const event = req.body;
  if (event?.event !== 'charge.success' || !event.data?.reference) {
    return success(res, null, 'Event ignored');
  }

  const serviceSettled = await settlePaystackWebhookPayment(event.data, { quiet: true });
  const sponsorshipSettled = serviceSettled
    ? false
    : await settlePaystackSponsorship(event.data);
  const careerSettled = serviceSettled || sponsorshipSettled
    ? false
    : await settleCareerRequestPaystackPayment(event.data);
  if (!serviceSettled && !sponsorshipSettled && !careerSettled) {
    logger.warn({ reference: event.data.reference }, 'Paystack webhook was not applied');
  }
  return success(res, null, 'Webhook received');
});

export default { handlePaystackWebhook };
