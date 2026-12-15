import Payment from '../../models/Payment.js';
import PaymentMethod from '../../models/PaymentMethod.js';
import Course from '../../models/Course.js';
import Enrollment from '../../models/Enrollment.js';
import School from '../../models/School.js';
import ApiError from '../../utils/apiError.js';
import asyncHandler from '../../utils/asyncHandler.js';
import { success } from '../../utils/apiResponse.js';
import { getPagination, buildMeta } from '../../utils/pagination.js';
import { ENROLLMENT_STATUS, PAYMENT_STATUS } from '../../utils/constants.js';
import { getRedis } from '../../config/redis.js';
import mpesaService from '../../services/mpesaService.js';
import { generateReceiptPdf } from '../../services/receiptPdfService.js';

const normalizeKenyanPhone = (input) => {
  const digits = String(input || '').replace(/\D/g, '');
  if (digits.length === 12 && digits.startsWith('254')) return digits;
  if (digits.length === 10 && digits.startsWith('0')) return `254${digits.slice(1)}`;
  if (digits.length === 9) return `254${digits}`;
  return null;
};

const computeBalances = async (traineeId) => {
  const enrollments = await Enrollment.find({
    trainee: traineeId,
    status: { $in: [ENROLLMENT_STATUS.ACTIVE, ENROLLMENT_STATUS.COMPLETED] },
  })
    .populate('course', 'title feeCents')
    .lean();

  const payments = await Payment.find({ trainee: traineeId, status: PAYMENT_STATUS.COMPLETED })
    .select('course amountCents').lean();

  const paidByCourse = {};
  let totalPaidCents = 0;

  payments.forEach((p) => {
    const key = p.course?.toString();
    if (key) paidByCourse[key] = (paidByCourse[key] || 0) + p.amountCents;
    totalPaidCents += p.amountCents;
  });

  let totalExpectedCents = 0;
  const courses = enrollments.map((e) => {
    const fee = e.feeAtEnrollmentCents || e.course?.feeCents || 0;
    const paid = paidByCourse[e.course?._id?.toString()] || 0;
    totalExpectedCents += fee;
    return {
      enrollmentId: e._id,
      courseId: e.course?._id,
      title: e.course?.title,
      expectedCents: fee,
      paidCents: paid,
      balanceCents: Math.max(0, fee - paid),
    };
  });

  return {
    totalExpectedCents,
    totalPaidCents,
    totalBalanceCents: Math.max(0, totalExpectedCents - totalPaidCents),
    courses,
  };
};

export const getMyPayments = asyncHandler(async (req, res) => {
  const traineeId = req.user.traineeRef;
  const { page, limit, skip } = getPagination(req.query);

  const [items, total] = await Promise.all([
    Payment.find({ trainee: traineeId })
      .populate('course', 'title')
      .populate('method', 'name')
      .sort({ paidAt: -1 }).skip(skip).limit(limit).lean(),
    Payment.countDocuments({ trainee: traineeId }),
  ]);

  const balances = await computeBalances(traineeId);

  return success(res, { items, meta: buildMeta(total, page, limit), balances }, 'OK');
});

export const getMyBalance = asyncHandler(async (req, res) => {
  const traineeId = req.user.traineeRef;
  const balances = await computeBalances(traineeId);
  return success(res, balances, 'OK');
});

export const initiatePayment = asyncHandler(async (req, res) => {
  const traineeId = req.user.traineeRef;
  const { courseId, amountCents, phone } = req.body;

  if (!courseId || !amountCents || !phone) {
    throw ApiError.badRequest('Course, amount and phone are required');
  }
  if (!Number.isInteger(amountCents) || amountCents < 100) {
    throw ApiError.badRequest('Amount must be at least KES 1');
  }

  const normalizedPhone = normalizeKenyanPhone(phone);
  if (!normalizedPhone) {
    throw ApiError.badRequest('Invalid phone number. Use format 2547XXXXXXXX.');
  }

  const enrollment = await Enrollment.findOne({
    trainee: traineeId,
    course: courseId,
    status: { $in: [ENROLLMENT_STATUS.ACTIVE, ENROLLMENT_STATUS.COMPLETED] },
  });
  if (!enrollment) throw ApiError.forbidden('You are not enrolled in this course');

  const course = await Course.findById(courseId).select('title').lean();
  if (!course) throw ApiError.notFound('Course not found');

  const mpesaMethod = await PaymentMethod.findOne({ code: 'mpesa', isActive: true });
  if (!mpesaMethod) throw ApiError.badRequest('M-Pesa is not configured');

  const school = await School.findOne();
  const prefix = school?.receiptPrefix || 'RCPT';
  const year = new Date().getFullYear();
  const redis = getRedis();
  const seq = await redis.incr(`receipt_seq:${year}`);
  const receiptNo = `${prefix}-${year}-${String(seq).padStart(6, '0')}`;

  const payment = await Payment.create({
    receiptNo,
    trainee: traineeId,
    course: courseId,
    enrollment: enrollment._id,
    amountCents,
    currency: 'KES',
    method: mpesaMethod._id,
    methodCode: 'mpesa',
    status: 'pending',
    recordedBy: req.user.id,
  });

  const result = await mpesaService.stkPush({
    phone: normalizedPhone,
    amountCents,
    accountReference: receiptNo,
    description: `Payment for ${course.title}`,
  });

  if (!result.success) {
    payment.status = 'failed';
    await payment.save();
    throw ApiError.badRequest(result.error?.errorMessage || 'M-Pesa request failed');
  }

  payment.checkoutRequestId = result.data.CheckoutRequestID;
  await payment.save();

  return success(res, {
    paymentId: payment._id,
    checkoutRequestId: result.data.CheckoutRequestID,
    receiptNo,
  }, 'STK push sent');
});

export const getPaymentStatus = asyncHandler(async (req, res) => {
  const traineeId = req.user.traineeRef;
  const payment = await Payment.findById(req.params.id)
    .select('status amountCents receiptNo paidAt mpesaReceiptNo trainee')
    .lean();

  if (!payment) throw ApiError.notFound('Payment not found');
  if (payment.trainee.toString() !== traineeId.toString()) {
    throw ApiError.forbidden('Not your payment');
  }

  return success(res, {
    status: payment.status,
    amountCents: payment.amountCents,
    receiptNo: payment.receiptNo,
    paidAt: payment.paidAt,
    mpesaReceiptNo: payment.mpesaReceiptNo,
  }, 'OK');
});

export const downloadMyReceipt = asyncHandler(async (req, res) => {
  const traineeId = req.user.traineeRef;
  const payment = await Payment.findById(req.params.id)
    .populate('trainee', 'name admissionNumber')
    .populate('course', 'title feeCents')
    .populate('enrollment', 'feeAtEnrollmentCents')
    .populate('method', 'name')
    .lean();

  if (!payment) throw ApiError.notFound('Payment not found');
  if (payment.trainee._id.toString() !== traineeId.toString()) {
    throw ApiError.forbidden('Not your payment');
  }
  if (payment.status !== PAYMENT_STATUS.COMPLETED) {
    throw ApiError.badRequest('Receipt is only available for completed payments');
  }

  const school = await School.findOne().lean();
  const pdfBuffer = await generateReceiptPdf({ school, payment });

  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('Content-Disposition', `attachment; filename="Receipt-${payment.receiptNo}.pdf"`);
  res.send(pdfBuffer);
});

export default {
  getMyPayments,
  getMyBalance,
  initiatePayment,
  getPaymentStatus,
  downloadMyReceipt,
};