import { Router } from 'express';

import dashboardRoutes from './dashboardRoutes.js';
import coursesRoutes from './coursesRoutes.js';
import profileRoutes from './profileRoutes.js';
import notificationsRoutes from './notificationsRoutes.js';
import liveSessionsRoutes from './liveSessionsRoutes.js';

const router = Router();

router.use('/dashboard', dashboardRoutes);
router.use('/courses', coursesRoutes);
router.use('/profile', profileRoutes);
router.use('/notifications', notificationsRoutes);
router.use('/live-sessions', liveSessionsRoutes);

export default router;