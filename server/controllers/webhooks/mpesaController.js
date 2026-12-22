import Payment from '../../models/Payment.js';
import ServiceRequest from '../../models/ServiceRequest.js';
import CareerRequest from '../../models/CareerRequest.js';
import Applicant from '../../models/Applicant.js';
import Trainee from '../../models/Trainee.js';
import Sponsorship from '../../models/Sponsorship.js';
import School from '../../models/School.js';
import Enrollment from '../../models/Enrollment.js';
import asyncHandler from '../../utils/asyncHandler.js';
import { success } from '../../utils/apiResponse.js';
import mpesaService from '../../services/mpesaService.js';
import logger from '../../utils/logger.js';
import { PAYMENT_STATUS } from '../../utils/constants.js';
import { dispatch } from '../../utils/dispatcher.js';
import emailService from '../../services/emailService.js';
import { getBrand } from '../../config/brand.js';
import { getAdmissionLetterAppUrl } from '../../utils/admissionLetterUrl.js';
import { formatMoney } from '../../utils/money.js';
import {
  markServiceRequestPaid,
  markServiceRequestPaymentFailed,
} from '../../services/serviceRequestPaymentService.js';
import {
  markCareerRequestPaid,
  markCareerRequestPaymentFailed,
} from '../../services/careerRequestPaymentService.js';

export const handleCallback = asyncHandler(async (req, res) => {
  const parsed = mpesaService.parseCallback(req.body);
  
  if (!parsed || typeof parsed.checkoutRequestId !== 'string' || !parsed.checkoutRequestId.trim()) {
    logger.warn({ body: req.body }, 'Invalid M-Pesa callback format');
    return success(res, null, 'Ignored');
  }

  const sponsorship = await Sponsorship.findOne({
    checkoutRequestId: parsed.checkoutRequestId,
  });
  if (sponsorship) {
    if (parsed.success) {
      const amountMinor = Number(parsed.amount) * 100;
      if (amountMinor !== sponsorship.amountCents) {
        logger.warn(
          { sponsorshipId: sponsorship._id, expectedAmountCents: sponsorship.amountCents, receivedAmount: parsed.amount },
          'Sponsorship M-Pesa callback amount did not match',
        );
        return success(res, null, 'Ignored');
      }
      if (sponsorship.status !== 'paid') {
        sponsorship.status = 'paid';
        sponsorship.receipt = parsed.mpesaReceiptNo;
        sponsorship.paidAt = new Date();
        sponsorship.failureMessage = '';
        await sponsorship.save();
        dispatch(async () => {
          const brand = await getBrand();
          const amountFormatted = formatMoney(sponsorship.amountCents, sponsorship.currency);
          await Promise.all([
            emailService.sponsorshipPaymentReceived({
              to: sponsorship.donor.email,
              brand,
              name: sponsorship.donor.name,
              packageTitle: sponsorship.packageTitle,
              reference: sponsorship.reference,
              amountFormatted,
              receipt: sponsorship.receipt,
            }),
            emailService.adminSponsorshipPaymentReceived({
              brand,
              name: sponsorship.donor.name,
              email: sponsorship.donor.email,
              phone: sponsorship.donor.phone,
              country: sponsorship.donor.country,
              packageTitle: sponsorship.packageTitle,
              reference: sponsorship.reference,
              amountFormatted,
              paymentProvider: sponsorship.paymentProvider,
              receipt: sponsorship.receipt,
              notes: sponsorship.notes || '',
              adminUrl: `${process.env.APP_URL?.replace(/\/+$/, '') || ''}/school/sponsorships`,
            }),
          ]);
        }, {
          occasion: 'sponsorshipPaymentReceived',
          sponsorshipId: String(sponsorship._id),
        });
      }
    } else if (sponsorship.status !== 'paid') {
      sponsorship.status = 'failed';
      sponsorship.failureMessage = parsed.resultDesc || 'M-Pesa payment failed';
      await sponsorship.save();
    }
    return success(res, null, 'Sponsorship payment callback processed');
  }

  const careerRequest = await CareerRequest.findOne({
    $or: [
      { 'payment.checkoutRequestId': parsed.checkoutRequestId },
      { 'payment.attempts.checkoutRequestId': parsed.checkoutRequestId },
    ],
  });
  if (careerRequest) {
    const attempt = careerRequest.payment.checkoutRequestId === parsed.checkoutRequestId
      ? careerRequest.payment
      : careerRequest.payment.attempts.find(
        (item) => item.checkoutRequestId === parsed.checkoutRequestId,
      );
    if (!attempt) {
      logger.warn(
        { checkoutRequestId: parsed.checkoutRequestId },
        'Career payment callback did not match a payment attempt',
      );
      return success(res, null, 'Ignored');
    }
    if (parsed.success) {
      await markCareerRequestPaid(careerRequest, {
        reference: attempt.reference,
        provider: 'mpesa',
        amountMinor: Number(parsed.amount) * 100,
        currency: 'KES',
        receipt: parsed.mpesaReceiptNo,
      });
    } else {
      await markCareerRequestPaymentFailed(
        careerRequest,
        attempt.reference,
        parsed.resultDesc,
      );
    }
    return success(res, null, 'Career payment callback processed');
  }

  const serviceRequest = await ServiceRequest.findOne({
    'payment.checkoutRequestId': parsed.checkoutRequestId,
  });
  if (serviceRequest) {
    if (parsed.success) {
      await markServiceRequestPaid(serviceRequest, {
        provider: 'mpesa',
        amountMinor: Number(parsed.amount) * 100,
        currency: 'KES',
        receipt: parsed.mpesaReceiptNo,
      });
    } else {
      await markServiceRequestPaymentFailed(serviceRequest, parsed.resultDesc);
    }
    return success(res, null, 'Service payment callback processed');
  }

  const payment = await Payment.findOne({ checkoutRequestId: parsed.checkoutRequestId })
    .populate('trainee', 'name admissionNumber')
    .populate('course', 'title')
    .populate('method', 'name');
  
  if (!payment) {
    logger.warn({ checkoutRequestId: parsed.checkoutRequestId }, 'Payment not found for callback');
    return success(res, null, 'Ignored');
  }

  if (payment.status === PAYMENT_STATUS.COMPLETED) {
    return success(res, null, 'Already processed');
  }

  if (parsed.success) {
    if (payment.methodCode === 'mpesa_stk' && Number(parsed.amount) * 100 !== payment.amountCents) {
      logger.warn(
        { paymentId: payment._id, expectedAmountCents: payment.amountCents, receivedAmount: parsed.amount },
        'M-Pesa callback amount did not match payment',
      );
      return success(res, null, 'Ignored');
    }

    let brand;
    let onlineAdmissionDetails = null;
    payment.status = PAYMENT_STATUS.COMPLETED;
    payment.mpesaReceiptNo = parsed.mpesaReceiptNo;
    payment.paidAt = new Date();
    
    if (payment.reference && payment.reference.startsWith('ADMIT-')) {
      const referenceNumber = payment.reference.replace('ADMIT-', '');
      
      const applicant = await Applicant.findOne({ referenceNumber }).populate('courseId');
      
      if (applicant && !applicant.traineeId) {
        const school = await School.findOne();
        let prefix = (school?.admissionPrefix || 'GSV').toUpperCase();
        prefix = prefix.replace(/\/+$/, ''); 
        
        const latestTrainee = await Trainee.findOne({
          admissionNumber: new RegExp(`^${prefix}/`)
        }).sort({ admissionNumber: -1 }).lean();

        let nextSeq = 1;
        if (latestTrainee && latestTrainee.admissionNumber) {
          const parts = latestTrainee.admissionNumber.split('/');
          const lastSeq = parseInt(parts[parts.length - 1], 10);
          if (!isNaN(lastSeq)) nextSeq = lastSeq + 1;
        }

        const seq = String(nextSeq).padStart(4, '0');
        const admissionNumber = `${prefix}/${seq}`;

        const trainee = await Trainee.create({
          name: applicant.name,
          email: applicant.email,
          phone: applicant.phone,
          idNumber: applicant.idNumber,
          gender: applicant.gender,
          dateOfBirth: applicant.dateOfBirth,
          address: applicant.address,
          admissionNumber,
          admissionSource: 'online',
          admissionDate: new Date(),
        });

        payment.trainee = trainee._id;
        
        await Enrollment.create({
          trainee: trainee._id,
          course: applicant.courseId._id,
          status: 'active',
          feeAtEnrollmentCents: applicant.courseId.feeCents,
          enrolledBy: null,
        });

        applicant.traineeId = trainee._id;
        await applicant.save();

        brand = await getBrand();
        const loginUrl = `${process.env.APP_URL}/trainee/auth/register`;
        
        dispatch(
          () => emailService.admissionLetter({ 
            to: applicant.email, 
            brand, 
            name: applicant.name, 
            admissionNumber,
            courseName: applicant.courseId.title,
            admissionLetterUrl: getAdmissionLetterAppUrl(applicant.referenceNumber),
          }),
          { occasion: 'admissionLetter', traineeId: String(trainee._id) }
        );

        onlineAdmissionDetails = {
          name: applicant.name,
          email: applicant.email,
          phone: applicant.phone,
          admissionNumber,
          courseName: applicant.courseId.title,
        };

        logger.info({ applicantId: applicant._id, traineeId: trainee._id }, 'Applicant auto-admitted via STK');
      }
    }

    if (!brand) brand = await getBrand();
    await payment.save();

    const amountFormatted = formatMoney(payment.amountCents, payment.currency || brand.currency);
    if (onlineAdmissionDetails) {
      dispatch(
        () => emailService.adminOnlineAdmissionCompleted({
          brand,
          ...onlineAdmissionDetails,
          amountFormatted,
          receiptNo: payment.receiptNo,
          mpesaReceiptNo: payment.mpesaReceiptNo,
        }),
        { occasion: 'adminOnlineAdmissionCompleted', paymentId: String(payment._id) }
      );
    } else {
      dispatch(
        () => emailService.adminPaymentRecorded({
          brand,
          traineeName: payment.trainee?.name || 'Online admission applicant',
          admissionNumber: payment.trainee?.admissionNumber || '',
          courseName: payment.course?.title || 'Course unavailable',
          amountFormatted,
          receiptNo: payment.receiptNo,
          paymentMethod: payment.method?.name || payment.methodCode,
          reference: payment.mpesaReceiptNo || payment.reference,
        }),
        { occasion: 'adminPaymentRecorded', paymentId: String(payment._id) }
      );
    }

    logger.info({ paymentId: payment._id }, 'Payment completed via M-Pesa');
  } else {
    payment.status = PAYMENT_STATUS.FAILED;
    await payment.save();
    logger.warn({ paymentId: payment._id, desc: parsed.resultDesc }, 'M-Pesa payment failed');
  }

  return success(res, null, 'Callback processed');
});

export default { handleCallback };