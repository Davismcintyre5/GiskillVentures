import cron from 'node-cron';
import LiveSession from '../models/LiveSession.js';
import { notifySessionTrainees } from '../services/liveSessionNotificationService.js';
import logger from '../utils/logger.js';

const CRON = '* * * * *';
const REMINDER_WINDOW_MS = 2 * 60 * 1000;
const REMINDERS = [
  { key: 'reminder_1h', minutesBefore: 60 },
  { key: 'reminder_10m', minutesBefore: 10 },
];

const run = async () => {
  const now = new Date();
  const sessions = await LiveSession.find({
    status: 'scheduled',
    scheduledAt: {
      $gte: new Date(now.getTime() - REMINDER_WINDOW_MS),
      $lte: new Date(now.getTime() + 60 * 60 * 1000 + REMINDER_WINDOW_MS),
    },
  })
    .populate('course', 'title')
    .lean();

  for (const session of sessions) {
    for (const reminder of REMINDERS) {
      const dueAt = new Date(session.scheduledAt.getTime() - reminder.minutesBefore * 60 * 1000);
      const timeUntilDue = dueAt.getTime() - now.getTime();
      if (timeUntilDue > 0 || timeUntilDue < -REMINDER_WINDOW_MS) continue;

      const claimFilter = {
        _id: session._id,
        status: 'scheduled',
        remindersSentAt: { $ne: reminder.key },
      };
      if (reminder.key === 'reminder_1h') claimFilter.reminderSentAt = null;
      const claim = await LiveSession.updateOne(
        claimFilter,
        { $addToSet: { remindersSentAt: reminder.key } },
      );
      if (!claim.modifiedCount) continue;

      try {
        await notifySessionTrainees(session, reminder.key);
      } catch (err) {
        await LiveSession.updateOne(
          { _id: session._id },
          { $pull: { remindersSentAt: reminder.key } },
        );
        logger.error(
          { err, sessionId: String(session._id), reminder: reminder.key },
          'Failed to send live session reminder',
        );
      }
    }
  }

  if (sessions.length) {
    logger.info({ sessions: sessions.length }, 'liveSessionReminders: done');
  }
};

export const liveSessionRemindersScheduler = {
  name: 'liveSessionReminders',
  schedule: CRON,
  register: () => cron.schedule(CRON, run, { timezone: 'Africa/Nairobi' }),
  run,
};

export default liveSessionRemindersScheduler;
