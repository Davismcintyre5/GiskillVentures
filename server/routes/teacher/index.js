import { Router } from 'express';

import dashboardRoutes from './dashboardRoutes.js';
import coursesRoutes from './coursesRoutes.js';
import profileRoutes from './profileRoutes.js';
import notificationsRoutes from './notificationsRoutes.js';
import liveSessionsRoutes from './liveSessionsRoutes.js';
import modulesRoutes from './modulesRoutes.js';
import lessonsRoutes from './lessonsRoutes.js';
import workRoutes from './workRoutes.js';
import materialsRoutes from './materialsRoutes.js';

const router = Router();

router.use('/dashboard', dashboardRoutes);
router.use('/courses', coursesRoutes);
router.use('/profile', profileRoutes);
router.use('/notifications', notificationsRoutes);
router.use('/live-sessions', liveSessionsRoutes);
router.use('/modules', modulesRoutes);
router.use('/lessons', lessonsRoutes);
router.use('/work', workRoutes);
router.use('/materials', materialsRoutes);

export default router;