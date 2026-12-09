import cron from 'node-cron';
import LiveSession from '../models/LiveSession.js';
import Enrollment from '../models/Enrollment.js';
import { getBrand } from '../config/brand.js';
import { dispatch } from '../utils/dispatcher.js';
import emailService from '../services/emailService.js';
import smsService from '../services/smsService.js';
import { formatDateTime } from '../utils/date.js';
import { LIVE_SESSION_STATUS, ENROLLMENT_STATUS } from '../utils/constants.js';
import logger from '../utils/logger.js';

const CRON = '*/15 * * * *';

const run = async () => {
  const now = new Date();
  const windowStart = new Date(now.getTime() + 55 * 60 * 1000);
  const windowEnd = new Date(now.getTime() + 65 * 60 * 1000);

  const sessions = await LiveSession.find({
    status: LIVE_SESSION_STATUS.SCHEDULED,
    reminderSentAt: null,
    scheduledAt: { $gte: windowStart, $lte: windowEnd },
  })
    .populate('course', 'title')
    .lean();

  if (sessions.length === 0) return;

  const brand = await getBrand();

  for (const s of sessions) {
    const enrollments = await Enrollment.find({
      course: s.course?._id,
      status: ENROLLMENT_STATUS.ACTIVE,
    })
      .populate('trainee', 'name email phone userId')
      .lean();

    const timeFormatted = formatDateTime(s.scheduledAt);

    for (const e of enrollments) {
      if (!e.trainee) continue;

      if (e.trainee.email) {
        dispatch(
          () =>
            emailService.liveSessionReminder({
              to: e.trainee.email,
              brand,
              name: e.trainee.name,
              courseName: s.course?.title || 'Course',
              scheduledAtFormatted: timeFormatted,
              joinUrl: `${brand.domain}/trainee/live-sessions`,
            }),
          { occasion: 'liveSessionReminder', sessionId: String(s._id), traineeId: String(e.trainee._id) },
        );
      }

      if (e.trainee.phone) {
        dispatch(
          () =>
            smsService.liveSessionReminder({
              to: e.trainee.phone,
              brand,
              name: e.trainee.name,
              courseName: s.course?.title || 'Course',
              timeFormatted,
            }),
          { occasion: 'liveSessionReminderSms', sessionId: String(s._id), traineeId: String(e.trainee._id) },
        );
      }
    }

    await LiveSession.updateOne({ _id: s._id }, { $set: { reminderSentAt: new Date() } });
  }

  logger.info({ sessions: sessions.length }, 'liveSessionReminders: done');
};

export const liveSessionRemindersScheduler = {
  name: 'liveSessionReminders',
  schedule: CRON,
  register: () => cron.schedule(CRON, run, { timezone: 'Africa/Nairobi' }),
  run,
};

export default liveSessionRemindersScheduler;