import Notification from '../models/Notification.js';
import { getIO } from '../config/socket.js';
import { SOCKET_EVENTS, SOCKET_ROOMS } from '../utils/constants.js';
import logger from '../utils/logger.js';

export const createNotification = async ({ user, type, title, message = '', data = {}, link = '' }) => {
  try {
    const doc = await Notification.create({ user, type, title, message, data, link });

    try {
      const io = getIO();
      io.to(SOCKET_ROOMS.user(String(user))).emit(SOCKET_EVENTS.NOTIFICATION_NEW, {
        _id: doc._id,
        type: doc.type,
        title: doc.title,
        message: doc.message,
        data: doc.data,
        link: doc.link,
        createdAt: doc.createdAt,
      });
    } catch (socketErr) {
      logger.warn({ err: socketErr.message }, 'Socket notification emit failed');
    }

    return doc;
  } catch (err) {
    logger.error({ err }, 'Failed to create notification');
    return null;
  }
};

export const createMany = async (userIds, payload) => {
  if (!userIds || userIds.length === 0) return [];
  return Promise.all(userIds.map((userId) => createNotification({ user: userId, ...payload })));
};

export const markRead = async (notificationId, userId) => {
  return Notification.updateOne(
    { _id: notificationId, user: userId },
    { $set: { readAt: new Date() } },
  );
};

export const markAllRead = async (userId) => {
  return Notification.updateMany(
    { user: userId, readAt: null },
    { $set: { readAt: new Date() } },
  );
};

export const unreadCount = async (userId) => {
  return Notification.countDocuments({ user: userId, readAt: null });
};

export default { createNotification, createMany, markRead, markAllRead, unreadCount };