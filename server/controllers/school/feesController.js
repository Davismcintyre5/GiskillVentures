import Enrollment from '../../models/Enrollment.js';
import Payment from '../../models/Payment.js';
import asyncHandler from '../../utils/asyncHandler.js';
import { success } from '../../utils/apiResponse.js';
import { ENROLLMENT_STATUS, PAYMENT_STATUS } from '../../utils/constants.js';

export const getFinanceDashboard = asyncHandler(async (req, res) => {
  const enrollments = await Enrollment.find({
    status: { $in: [ENROLLMENT_STATUS.ACTIVE, ENROLLMENT_STATUS.COMPLETED] },
  })
    .populate('course', 'title feeCents')
    .populate('trainee', 'name admissionNumber phone email')
    .lean();

  const payments = await Payment.find({ status: PAYMENT_STATUS.COMPLETED })
    .select('trainee amountCents')
    .lean();

  const traineeMap = new Map();

  enrollments.forEach((e) => {
    if (!e.trainee) return;
    const tId = e.trainee._id.toString();
    if (!traineeMap.has(tId)) {
      traineeMap.set(tId, {
        trainee: e.trainee,
        expectedFees: 0,
        totalPaid: 0,
        balance: 0,
        courses: []
      });
    }
    const expected = e.feeAtEnrollmentCents || e.course?.feeCents || 0;
    const record = traineeMap.get(tId);
    record.expectedFees += expected;
    if (e.course?.title) {
      record.courses.push(e.course.title);
    }
  });

  payments.forEach((p) => {
    const tId = p.trainee.toString();
    if (traineeMap.has(tId)) {
      traineeMap.get(tId).totalPaid += p.amountCents;
    }
  });

  let totalRevenueCents = 0;
  let totalOutstandingCents = 0;
  const ledgers = [];

  traineeMap.forEach((record) => {
    record.balance = Math.max(0, record.expectedFees - record.totalPaid);
    totalRevenueCents += record.totalPaid;
    totalOutstandingCents += record.balance;
    ledgers.push(record);
  });

  ledgers.sort((a, b) => b.balance - a.balance);

  return success(res, {
    totalRevenueCents,
    totalOutstandingCents,
    ledgers
  });
});

export default { getFinanceDashboard };