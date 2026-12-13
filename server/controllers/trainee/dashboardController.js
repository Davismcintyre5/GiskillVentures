import Enrollment from '../../models/Enrollment.js';
import Payment from '../../models/Payment.js';
import Certificate from '../../models/Certificate.js';
import asyncHandler from '../../utils/asyncHandler.js';
import { success } from '../../utils/apiResponse.js';

export const getDashboard = asyncHandler(async (req, res) => {
  const traineeId = req.user.traineeRef;

  const [enrollments, payments, certificates] = await Promise.all([
    Enrollment.find({ trainee: traineeId, status: 'active' })
      .populate('course', 'title slug thumbnailUrl')
      .lean(),
    Payment.find({ trainee: traineeId, status: 'completed' }).select('amountCents').lean(),
    Certificate.find({ trainee: traineeId }).lean(),
  ]);

  const totalPaidCents = payments.reduce((sum, p) => sum + p.amountCents, 0);

  return success(res, {
    activeCourses: enrollments,
    totalPaidCents,
    certificatesEarned: certificates.length,
  });
});

export default { getDashboard };