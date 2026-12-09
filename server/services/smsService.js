import bridgeClient from '../config/bridge.js';
import env from '../config/env.js';
import logger from '../utils/logger.js';
import * as templates from '../templates/smsTemplates.js';
import Notification from '../models/Notification.js';
import SystemSettings from '../models/SystemSettings.js';
import User from '../models/User.js';
import { getSchoolConfig } from '../config/adminConfig.js';

const sendRaw = async ({ to, content, type = 'transactional' }) => {
  const [settings, school] = await Promise.all([
    SystemSettings.findOne().select('smsEnabled').lean(),
    getSchoolConfig(),
  ]);
  if (settings?.smsEnabled !== true) {
    logger.info({ to, content }, 'SMS disabled — log only');
    return { success: true, skipped: true };
  }

  const digits = String(to || '').replace(/\D/g, '');

  try {
    const { data } = await bridgeClient.post('/sms/send', {
      to: digits,
      content: String(content).slice(0, 480),
      sender: school.smsSenderId || env.HDM_SMS_SENDER_ID || undefined,
      type,
    });

    logger.info({ to: digits, messageId: data?.messageId, credits: data?.creditsUsed }, 'SMS sent');
    return { success: true, messageId: data?.messageId };
  } catch (err) {
    const code = err.response?.data?.code;
    logger.error({ to: digits, code, err: err.message }, 'SMS send failed');

    if (code === 'LIMIT_001' || code === 'PAYMENT_REQUIRED') {
      await notifyAdmins(`SMS bridge error: ${code}`, err.response?.data?.error || 'SMS bridge unavailable');
    }

    return { success: false, code, error: err.message };
  }
};

const notifyAdmins = async (title, message) => {
  try {
    const admins = await User.find({ role: 'super_admin', isActive: true }).select('_id').lean();
    await Notification.insertMany(
      admins.map((a) => ({
        user: a._id,
        type: 'bridge_error',
        title,
        message,
        data: {},
      })),
    );
  } catch (err) {
    logger.error({ err }, 'Failed to notify admins');
  }
};

export const applicationReceived = ({ to, name, courseName, brand }) =>
  sendRaw({ to, content: templates.applicationReceived({ brand, name, courseName }) });

export const applicationAccepted = ({ to, name, courseName, brand }) =>
  sendRaw({ to, content: templates.applicationAccepted({ brand, name, courseName }) });

export const applicationRejected = ({ to, name, brand }) =>
  sendRaw({ to, content: templates.applicationRejected({ brand, name }) });

export const paymentReceivedTrainee = ({ to, name, amountFormatted, receiptNo, balanceFormatted, brand }) =>
  sendRaw({
    to,
    content: templates.paymentReceivedTrainee({ brand, name, amountFormatted, receiptNo, balanceFormatted }),
  });

export const paymentReceivedSuperAdmin = ({ to, traineeName, amountFormatted, receiptNo, brand }) =>
  sendRaw({
    to,
    content: templates.paymentReceivedSuperAdmin({ brand, traineeName, amountFormatted, receiptNo }),
  });

export const enrollmentConfirmed = ({ to, name, courseName, brand }) =>
  sendRaw({ to, content: templates.enrollmentConfirmed({ brand, name, courseName }) });

export const courseCompleted = ({ to, name, courseName, brand }) =>
  sendRaw({ to, content: templates.courseCompleted({ brand, name, courseName }) });

export const certificateReady = ({ to, name, courseName, brand }) =>
  sendRaw({ to, content: templates.certificateReady({ brand, name, courseName }) });

export const liveSessionReminder = ({ to, name, courseName, timeFormatted, brand }) =>
  sendRaw({
    to,
    content: templates.liveSessionReminder({ brand, name, courseName, timeFormatted }),
  });

export default {
  applicationReceived,
  applicationAccepted,
  applicationRejected,
  paymentReceivedTrainee,
  paymentReceivedSuperAdmin,
  enrollmentConfirmed,
  courseCompleted,
  certificateReady,
  liveSessionReminder,
};