import Notification from '../../models/Notification.js';
import asyncHandler from '../../utils/asyncHandler.js';
import { success } from '../../utils/apiResponse.js';
import { getPagination, buildMeta } from '../../utils/pagination.js';

export const listNotifications = asyncHandler(async (req, res) => {
  const { page, limit, skip } = getPagination(req.query);

  const [items, total] = await Promise.all([
    Notification.find({ user: req.user.id }).sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
    Notification.countDocuments({ user: req.user.id }),
  ]);

  return success(res, { items, meta: buildMeta(total, page, limit) }, 'OK');
});

export const markAsRead = asyncHandler(async (req, res) => {
  await Notification.updateOne(
    { _id: req.params.id, user: req.user.id },
    { $set: { readAt: new Date() } }
  );
  return success(res, null, 'Marked as read');
});

export const markAllAsRead = asyncHandler(async (req, res) => {
  await Notification.updateMany(
    { user: req.user.id, readAt: null },
    { $set: { readAt: new Date() } }
  );
  return success(res, null, 'All marked as read');
});

export default { listNotifications, markAsRead, markAllAsRead };