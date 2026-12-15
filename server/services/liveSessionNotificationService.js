import Enrollment from '../models/Enrollment.js';
import User from '../models/User.js';
import { getBrand } from '../config/brand.js';
import emailService from './emailService.js';
import smsService from './smsService.js';
import notificationService from './notificationService.js';
import { dispatch } from '../utils/dispatcher.js';
import { formatDateTime } from '../utils/date.js';

const sessionLink = (brand, sessionId) =>
  `${brand.appUrl.replace(/\/+$/, '')}/trainee/live-sessions/${sessionId}`;

export const notifySessionTrainees = async (session, kind) => {
  const enrollments = await Enrollment.find({
    course: session.course?._id || session.course,
    status: 'active',
  })
    .populate('trainee', 'name email phone userId')
    .lean();

  const trainees = enrollments.map((enrollment) => enrollment.trainee).filter(Boolean);
  if (!trainees.length) return;

  const userIds = trainees.map((trainee) => trainee.userId).filter(Boolean);
  const missingUserRefs = trainees.filter((trainee) => !trainee.userId).map((trainee) => trainee._id);
  if (missingUserRefs.length) {
    const users = await User.find({
      role: 'trainee',
      traineeRef: { $in: missingUserRefs },
      isActive: true,
    }).select('_id traineeRef').lean();
    const userByTrainee = new Map(users.map((user) => [String(user.traineeRef), user._id]));
    for (const trainee of trainees) {
      const userId = trainee.userId || userByTrainee.get(String(trainee._id));
      if (userId) userIds.push(userId);
    }
  }

  const brand = await getBrand();
  const courseName = session.course?.title || 'Course';
  const link = sessionLink(brand, session._id);
  const scheduledAtFormatted = formatDateTime(session.scheduledAt);
  const contentByKind = {
    scheduled: {
      type: 'live_session_scheduled',
      title: 'New live session scheduled',
      message: `${session.title} for ${courseName} is scheduled for ${scheduledAtFormatted}.`,
    },
    reminder_1h: {
      type: 'live_session_reminder',
      title: 'Live session in 1 hour',
      message: `${session.title} for ${courseName} starts at ${scheduledAtFormatted}.`,
    },
    reminder_10m: {
      type: 'live_session_reminder',
      title: 'Live session in 10 minutes',
      message: `${session.title} for ${courseName} starts at ${scheduledAtFormatted}.`,
    },
    started: {
      type: 'live_session_started',
      title: 'Your live session is starting now',
      message: `${session.title} for ${courseName} is live. Join your trainer and coursemates.`,
    },
  };
  const content = contentByKind[kind];
  if (!content) throw new Error(`Unknown live session notification kind: ${kind}`);

  const uniqueUserIds = [...new Set(userIds.map(String))];
  await notificationService.createMany(uniqueUserIds, {
    ...content,
    data: {
      sessionId: String(session._id),
      courseId: String(session.course?._id || session.course),
      scheduledAt: session.scheduledAt,
    },
    link,
  });

  for (const trainee of trainees) {
    const emailContext = {
      to: trainee.email,
      brand,
      name: trainee.name || 'Trainee',
      courseName,
      sessionTitle: session.title,
      description: session.description,
      scheduledAtFormatted,
      durationMinutes: session.durationMinutes,
      joinUrl: link,
    };

    if (trainee.email && kind === 'scheduled') {
      dispatch(() => emailService.liveSessionScheduled(emailContext), {
        occasion: 'liveSessionScheduled',
        sessionId: String(session._id),
        traineeId: String(trainee._id),
      });
    } else if (trainee.email && kind === 'started') {
      dispatch(() => emailService.liveSessionStarted(emailContext), {
        occasion: 'liveSessionStarted',
        sessionId: String(session._id),
        traineeId: String(trainee._id),
      });
    } else if (trainee.email) {
      const reminderLabel = kind === 'reminder_1h'
        ? 'Live session in 1 hour'
        : 'Live session in 10 minutes';
      dispatch(() => emailService.liveSessionReminder({ ...emailContext, reminderLabel }), {
        occasion: kind === 'reminder_1h' ? 'liveSessionReminder1h' : 'liveSessionReminder10m',
        sessionId: String(session._id),
        traineeId: String(trainee._id),
      });
    }

    if (trainee.phone && kind === 'reminder_1h') {
      dispatch(() => smsService.liveSessionReminder({
        to: trainee.phone,
        brand,
        name: trainee.name || 'Trainee',
        courseName,
        timeFormatted: scheduledAtFormatted,
      }), {
        occasion: 'liveSessionReminderSms',
        sessionId: String(session._id),
        traineeId: String(trainee._id),
      });
    }
  }
};

export default { notifySessionTrainees };
