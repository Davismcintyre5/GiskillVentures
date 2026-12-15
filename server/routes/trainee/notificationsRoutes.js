import { Router } from 'express';
import {
  deleteAllNotifications,
  getUnreadCount,
  listNotifications,
  markAllAsRead,
  markAsRead,
} from '../../controllers/trainee/notificationsController.js';

const router = Router();

router.get('/', listNotifications);
router.get('/unread-count', getUnreadCount);
router.patch('/read-all', markAllAsRead);
router.patch('/:id/read', markAsRead);
router.delete('/all', deleteAllNotifications);

export default router;