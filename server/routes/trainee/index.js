import { Router } from 'express';

import dashboardRoutes from './dashboardRoutes.js';
import coursesRoutes from './coursesRoutes.js';
import liveSessionsRoutes from './liveSessionsRoutes.js';
import profileRoutes from './profileRoutes.js';
import notificationsRoutes from './notificationsRoutes.js';

const router = Router();

router.use('/dashboard', dashboardRoutes);
router.use('/courses', coursesRoutes);
router.use('/live-sessions', liveSessionsRoutes);
router.use('/profile', profileRoutes);
router.use('/notifications', notificationsRoutes);

export default router;