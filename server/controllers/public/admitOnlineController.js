import Applicant from '../../models/Applicant.js';
import Course from '../../models/Course.js';
import School from '../../models/School.js';
import Payment from '../../models/Payment.js';
import PaymentMethod from '../../models/PaymentMethod.js';
import ApiError from '../../utils/apiError.js';
import asyncHandler from '../../utils/asyncHandler.js';
import { success } from '../../utils/apiResponse.js';
import mpesaService from '../../services/mpesaService.js';
import { getRedis } from '../../config/redis.js';
import { PAYMENT_STATUS, PHONE_REGEX } from '../../utils/constants.js';
import { normalizeKenyanPhone } from '../../utils/phone.js';
import { generateAdmissionLetterPdf } from '../../services/admissionLetterPdfService.js';
import { getSettingsConfig } from '../../config/adminConfig.js';

const ensureOnlineAdmissionEnabled = async () => {
  const settings = await getSettingsConfig();
  if (settings.allowOnlineAdmission === false) {
    throw ApiError.forbidden('Online admission is currently unavailable.');
  }
};

export const checkAdmissionStatus = asyncHandler(async (req, res) => {
  await ensureOnlineAdmissionEnabled();
  const { ref } = req.params;
  
  const applicant = await Applicant.findOne({ 
    referenceNumber: ref.toUpperCase(),
  }).populate('courseId').populate('traineeId', 'admissionNumber admissionDate').lean();

  if (!applicant) {
    throw ApiError.notFound('Reference number not found.');
  }

  if (applicant.status !== 'accepted') {
    throw ApiError.badRequest('This offer has not been accepted yet.');
  }
  
  if (applicant.traineeId) {
    return success(res, {
      isAdmitted: true,
      name: applicant.name,
      email: applicant.email,
      admissionNumber: applicant.traineeId.admissionNumber,
    }, 'Already admitted');
  }

  return success(res, {
    isAdmitted: false,
    name: applicant.name,
    email: applicant.email,
    phone: applicant.phone,
    idNumber: applicant.idNumber,
    gender: applicant.gender,
    dateOfBirth: applicant.dateOfBirth,
    address: applicant.address,
    course: applicant.courseId,
    depositRequiredCents: applicant.courseId?.depositCents || 0,
  }, 'OK');
});

export const downloadAdmissionLetterPdf = asyncHandler(async (req, res) => {
  const applicant = await Applicant.findOne({
    referenceNumber: req.params.ref.toUpperCase(),
    status: 'accepted',
  })
    .populate('courseId')
    .populate('traineeId', 'admissionNumber admissionDate')
    .lean();

  if (!applicant?.traineeId) {
    throw ApiError.notFound('Admission letter not found.');
  }

  const school = await School.findOne().lean();
  const pdfBuffer = await generateAdmissionLetterPdf({ school, applicant });
  const safeRef = applicant.referenceNumber.replace(/[^a-z0-9-]/gi, '-');

  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('Cache-Control', 'private, no-store');
  res.setHeader('Content-Disposition', `attachment; filename="Admission-Letter-${safeRef}.pdf"`);
  res.setHeader('Content-Length', pdfBuffer.length);
  return res.send(pdfBuffer);
});

export const initiateAdmitPayment = asyncHandler(async (req, res) => {
  await ensureOnlineAdmissionEnabled();
  const { ref } = req.params;
  const { phone, idNumber, gender, dateOfBirth, address } = req.body;
  const mpesaPhone = normalizeKenyanPhone(phone);

  if (!PHONE_REGEX.test(mpesaPhone)) {
    throw ApiError.badRequest('Enter a valid M-Pesa phone number, such as 0712345678.');
  }

  const applicant = await Applicant.findOne({ 
    referenceNumber: ref.toUpperCase(),
    status: 'accepted'
  }).populate('courseId');

  if (!applicant) throw ApiError.notFound('Reference number not found.');
  if (applicant.traineeId) throw ApiError.badRequest('You have already been admitted.');

  const course = applicant.courseId;
  const depositAmount = course.depositCents;

  if (!depositAmount || depositAmount <= 0) {
    throw ApiError.badRequest('No deposit required for this course. Contact admin.');
  }

  // Update applicant with new details
  applicant.phone = mpesaPhone;
  applicant.idNumber = idNumber || applicant.idNumber;
  applicant.gender = gender || applicant.gender;
  applicant.dateOfBirth = dateOfBirth || applicant.dateOfBirth;
  applicant.address = address || applicant.address;
  await applicant.save();

  const school = await School.findOne();
  const prefix = school?.receiptPrefix || 'RCPT';
  const year = new Date().getFullYear();
  const redis = getRedis();
  const seq = await redis.incr(`receipt_seq:${year}`);
  const receiptNo = `${prefix}-${year}-${String(seq).padStart(6, '0')}`;

  const mpesaMethod = await PaymentMethod.findOne({ code: 'mpesa', isActive: true });
  if (!mpesaMethod) throw ApiError.badRequest('M-Pesa is not configured.');

  const payment = await Payment.create({
    receiptNo,
    trainee: null,
    course: course._id,
    amountCents: depositAmount,
    currency: 'KES',
    method: mpesaMethod._id,
    methodCode: 'mpesa',
    reference: `ADMIT-${applicant.referenceNumber}`,
    status: PAYMENT_STATUS.PENDING,
    recordedBy: null,
  });

  const result = await mpesaService.stkPush({
    phone: mpesaPhone,
    amountCents: depositAmount,
    accountReference: receiptNo,
    description: 'AdmitDeposit',
  });

  if (!result.success) {
    payment.status = PAYMENT_STATUS.FAILED;
    await payment.save();
    throw ApiError.badRequest(result.error?.errorMessage || 'M-Pesa request failed');
  }

  payment.checkoutRequestId = result.data.CheckoutRequestID;
  await payment.save();

  return success(res, { 
    paymentId: payment._id, 
    checkoutRequestId: result.data.CheckoutRequestID 
  }, 'STK push sent to phone');
});

export default { checkAdmissionStatus, downloadAdmissionLetterPdf, initiateAdmitPayment };