import Payment from '../../models/Payment.js';
import Enrollment from '../../models/Enrollment.js';
import PaymentMethod from '../../models/PaymentMethod.js';
import Trainee from '../../models/Trainee.js';
import Course from '../../models/Course.js';
import School from '../../models/School.js';
import ApiError from '../../utils/apiError.js';
import asyncHandler from '../../utils/asyncHandler.js';
import { success } from '../../utils/apiResponse.js';
import { getPagination, buildMeta } from '../../utils/pagination.js';
import { PAYMENT_STATUS } from '../../utils/constants.js';
import { formatMoney } from '../../utils/money.js';
import { getBrand } from '../../config/brand.js';
import { dispatch } from '../../utils/dispatcher.js';
import emailService from '../../services/emailService.js';
import smsService from '../../services/smsService.js';
import { getRedis } from '../../config/redis.js';
import { generateReceiptPdf } from '../../services/receiptPdfService.js'; // <-- We need to create this
import logger from '../../utils/logger.js';

export const listPayments = asyncHandler(async (req, res) => {
  const { page, limit, skip } = getPagination(req.query);
  const filter = {};
  if (req.query.traineeId) filter.trainee = req.query.traineeId;
  if (req.query.status) filter.status = req.query.status;

  const [items, total] = await Promise.all([
    Payment.find(filter)
      .populate('trainee', 'name admissionNumber')
      .populate('course', 'title')
      .populate('method', 'name')
      .sort({ paidAt: -1 }).skip(skip).limit(limit).lean(),
    Payment.countDocuments(filter),
  ]);

  return success(res, { items, meta: buildMeta(total, page, limit) }, 'OK');
});

export const recordManualPayment = asyncHandler(async (req, res) => {
  const { traineeId, courseId, amountCents, methodId, reference, notes } = req.body;

  const trainee = await Trainee.findById(traineeId);
  if (!trainee) throw ApiError.notFound('Trainee not found');

  const course = await Course.findById(courseId);
  if (!course) throw ApiError.notFound('Course not found');

  const method = await PaymentMethod.findById(methodId);
  if (!method || !method.isActive) throw ApiError.badRequest('Invalid or inactive payment method');

  const enrollment = await Enrollment.findOne({ trainee: traineeId, course: courseId });

  const school = await School.findOne();
  const prefix = school?.receiptPrefix || 'RCPT';
  const year = new Date().getFullYear();
  const redis = getRedis();
  const seq = await redis.incr(`receipt_seq:${year}`);
  const receiptNo = `${prefix}-${year}-${String(seq).padStart(6, '0')}`;

  const payment = await Payment.create({
    receiptNo, trainee: traineeId, course: courseId, enrollment: enrollment?._id,
    amountCents, currency: 'KES', method: methodId, methodCode: method.code,
    reference, notes, status: PAYMENT_STATUS.COMPLETED,
    paidAt: new Date(), recordedBy: req.user.id,
  });

  const brand = await getBrand();
  const amountFormatted = formatMoney(amountCents, brand.currency);
  const receiptDownloadUrl = `${process.env.API_URL}/api/school/payments/${payment._id}/receipt`;

  dispatch(() => emailService.paymentReceipt({ 
    to: trainee.email, brand, name: trainee.name, amountFormatted, receiptNo, 
    pdfUrl: receiptDownloadUrl 
  }), { occasion: 'paymentReceipt' });

  dispatch(() => emailService.adminPaymentRecorded({
    brand,
    traineeName: trainee.name,
    admissionNumber: trainee.admissionNumber,
    courseName: course.title,
    amountFormatted,
    receiptNo,
    paymentMethod: method.name,
    reference,
  }), { occasion: 'adminPaymentRecorded', paymentId: String(payment._id) });

  dispatch(() => smsService.paymentReceivedTrainee({ 
    to: trainee.phone, brand, name: trainee.name, amountFormatted, receiptNo
  }), { occasion: 'paymentReceivedTrainee' });

  return success(res, payment, 'Payment recorded successfully');
});

export const downloadReceipt = asyncHandler(async (req, res) => {
  const payment = await Payment.findById(req.params.id)
    .populate('trainee', 'name admissionNumber')
    .populate('course', 'title')
    .populate('method', 'name')
    .lean();

  if (!payment) throw ApiError.notFound('Payment not found');
  if (payment.status !== PAYMENT_STATUS.COMPLETED) throw ApiError.badRequest('Cannot download receipt for voided payment');

  const school = await School.findOne().lean();
  
  try {
    const pdfBuffer = await generateReceiptPdf({ school, payment });
    
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="Receipt-${payment.receiptNo}.pdf"`);
    res.send(pdfBuffer);
  } catch (err) {
    logger.error({ err, paymentId: payment._id }, 'Failed to generate receipt PDF');
    throw ApiError.internal('Could not generate receipt PDF');
  }
});

export const voidPayment = asyncHandler(async (req, res) => {
  const { reason } = req.body;
  const payment = await Payment.findById(req.params.id);
  if (!payment) throw ApiError.notFound('Payment not found');
  if (payment.status === PAYMENT_STATUS.VOIDED) throw ApiError.badRequest('Payment already voided');

  payment.status = PAYMENT_STATUS.VOIDED;
  payment.voidedAt = new Date();
  payment.voidedBy = req.user.id;
  payment.voidReason = reason || 'No reason provided';
  await payment.save();

  return success(res, payment, 'Payment voided');
});

export default { listPayments, recordManualPayment, downloadReceipt, voidPayment };