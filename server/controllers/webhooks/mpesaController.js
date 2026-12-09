import Payment from '../../models/Payment.js';
import ApiError from '../../utils/apiError.js';
import asyncHandler from '../../utils/asyncHandler.js';
import { success } from '../../utils/apiResponse.js';
import mpesaService from '../../services/mpesaService.js';
import logger from '../../utils/logger.js';
import { PAYMENT_STATUS } from '../../utils/constants.js';

export const handleCallback = asyncHandler(async (req, res) => {
  const parsed = mpesaService.parseCallback(req.body);
  
  if (!parsed) {
    logger.warn({ body: req.body }, 'Invalid M-Pesa callback format');
    return success(res, null, 'Ignored'); 
  }

  logger.info({ checkoutRequestId: parsed.checkoutRequestId, success: parsed.success }, 'M-Pesa callback received');

  const payment = await Payment.findOne({ checkoutRequestId: parsed.checkoutRequestId });
  
  if (!payment) {
    logger.warn({ checkoutRequestId: parsed.checkoutRequestId }, 'Payment not found for callback');
    return success(res, null, 'Ignored');
  }

  
  if (payment.status === PAYMENT_STATUS.COMPLETED) {
    return success(res, null, 'Already processed');
  }

  if (parsed.success) {
    payment.status = PAYMENT_STATUS.COMPLETED;
    payment.mpesaReceiptNo = parsed.mpesaReceiptNo;
    payment.paidAt = new Date();
    await payment.save();
    
    
    logger.info({ paymentId: payment._id }, 'Payment completed via M-Pesa');
  } else {
    payment.status = PAYMENT_STATUS.FAILED;
    await payment.save();
    logger.warn({ paymentId: payment._id, desc: parsed.resultDesc }, 'M-Pesa payment failed');
  }

  return success(res, null, 'Callback processed');
});

export default { handleCallback };

