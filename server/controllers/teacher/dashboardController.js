import Course from '../../models/Course.js';
import Submission from '../../models/Submission.js';
import LiveSession from '../../models/LiveSession.js';
import asyncHandler from '../../utils/asyncHandler.js';
import { success } from '../../utils/apiResponse.js';

export const getDashboard = asyncHandler(async (req, res) => {
  const trainerId = req.user.trainerRef;

  const courses = await Course.find({ trainers: trainerId }).select('_id title').lean();
  const courseIds = courses.map((c) => c._id);

  const [pendingGrading, upcomingSessions] = await Promise.all([
    Submission.countDocuments({ course: { $in: courseIds }, status: 'submitted' }),
    LiveSession.countDocuments({ 
      trainer: trainerId, 
      status: 'scheduled',
      scheduledAt: { $gte: new Date() }
    })
  ]);

  return success(res, {
    totalCourses: courses.length,
    courses,
    pendingGrading,
    upcomingSessions,
  });
});

export default { getDashboard };