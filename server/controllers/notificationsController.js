import Notification from '../models/Notification.js';
import asyncHandler from '../utils/asyncHandler.js';
import { success } from '../utils/apiResponse.js';
import { getPagination, buildMeta } from '../utils/pagination.js';

export const listNotifications = asyncHandler(async (req, res) => {
  const { page, limit, skip } = getPagination(req.query);
  const filter = { user: req.user.id };

  const [items, total] = await Promise.all([
    Notification.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
    Notification.countDocuments(filter),
  ]);

  return success(res, { items, meta: buildMeta(total, page, limit) }, 'OK');
});

export const getUnreadCount = asyncHandler(async (req, res) => {
  const count = await Notification.countDocuments({ user: req.user.id, readAt: null });
  return success(res, { count }, 'OK');
});

export const markAsRead = asyncHandler(async (req, res) => {
  await Notification.updateOne(
    { _id: req.params.id, user: req.user.id },
    { $set: { readAt: new Date() } },
  );
  return success(res, null, 'Marked as read');
});

export const markAllAsRead = asyncHandler(async (req, res) => {
  const result = await Notification.updateMany(
    { user: req.user.id, readAt: null },
    { $set: { readAt: new Date() } },
  );
  return success(res, { modifiedCount: result.modifiedCount }, 'All marked as read');
});

export const deleteAllNotifications = asyncHandler(async (req, res) => {
  const result = await Notification.deleteMany({ user: req.user.id });
  return success(res, { deletedCount: result.deletedCount }, 'All notifications deleted');
});

export default {
  listNotifications,
  getUnreadCount,
  markAsRead,
  markAllAsRead,
  deleteAllNotifications,
};
