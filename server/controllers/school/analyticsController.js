import Trainee from '../../models/Trainee.js';
import Course from '../../models/Course.js';
import Payment from '../../models/Payment.js';
import Enrollment from '../../models/Enrollment.js';
import asyncHandler from '../../utils/asyncHandler.js';
import { success } from '../../utils/apiResponse.js';
import { PAYMENT_STATUS } from '../../utils/constants.js';

export const getAnalytics = asyncHandler(async (req, res) => {
  const [
    totalTrainees, totalCourses, totalEnrollments, revenueAgg, recentEnrollments
  ] = await Promise.all([
    Trainee.countDocuments({ isActive: true }),
    Course.countDocuments({ isPublished: true }),
    Enrollment.countDocuments({ status: 'active' }),
    Payment.aggregate([
      { $match: { status: PAYMENT_STATUS.COMPLETED } },
      { $group: { _id: null, total: { $sum: '$amountCents' } } }
    ]),
    Enrollment.find().sort({ enrolledAt: -1 }).limit(10).populate('trainee', 'name').populate('course', 'title').lean()
  ]);

  const totalRevenueCents = revenueAgg[0]?.total || 0;

  return success(res, {
    totalTrainees,
    totalCourses,
    totalEnrollments,
    totalRevenueCents,
    recentEnrollments,
  });
});

export default { getAnalytics };