import { Router } from 'express';
import { listNotifications, markAsRead, markAllAsRead } from '../../controllers/trainee/notificationsController.js';

const router = Router();

router.get('/', listNotifications);
router.patch('/read-all', markAllAsRead);
router.patch('/:id/read', markAsRead);

export default router;