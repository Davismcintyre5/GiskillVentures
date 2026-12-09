import Enrollment from '../../models/Enrollment.js';
import Payment from '../../models/Payment.js';
import ApiError from '../../utils/apiError.js';
import asyncHandler from '../../utils/asyncHandler.js';
import { success } from '../../utils/apiResponse.js';
import { PAYMENT_STATUS } from '../../utils/constants.js';

export const getTraineeBalance = asyncHandler(async (req, res) => {
  const enrollments = await Enrollment.find({ trainee: req.params.traineeId })
    .populate('course', 'title feeCents')
    .lean();

  const payments = await Payment.find({ trainee: req.params.traineeId, status: PAYMENT_STATUS.COMPLETED }).lean();
  const totalPaidCents = payments.reduce((sum, p) => sum + p.amountCents, 0);

  let totalFeeCents = 0;
  const ledger = enrollments.map(e => {
    const courseFee = e.feeAtEnrollmentCents || e.course?.feeCents || 0;
    totalFeeCents += courseFee;
    return {
      enrollmentId: e._id,
      course: e.course,
      feeCents: courseFee,
    };
  });

  const balanceCents = Math.max(0, totalFeeCents - totalPaidCents);

  return success(res, {
    ledger,
    totalFeeCents,
    totalPaidCents,
    balanceCents,
    payments
  });
});

export default { getTraineeBalance };