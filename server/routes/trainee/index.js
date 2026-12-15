import { Router } from 'express';

import dashboardRoutes from './dashboardRoutes.js';
import coursesRoutes from './coursesRoutes.js';
import liveSessionsRoutes from './liveSessionsRoutes.js';
import profileRoutes from './profileRoutes.js';
import notificationsRoutes from './notificationsRoutes.js';
import paymentsRoutes from './paymentsRoutes.js';
import progressRoutes from './progressRoutes.js';
import resultsRoutes from './resultsRoutes.js';
import certificatesRoutes from './certificatesRoutes.js';
import workRoutes from './workRoutes.js';
import materialsRoutes from './materialsRoutes.js';

const router = Router();

router.use('/dashboard', dashboardRoutes);
router.use('/courses', coursesRoutes);
router.use('/live-sessions', liveSessionsRoutes);
router.use('/profile', profileRoutes);
router.use('/notifications', notificationsRoutes);
router.use('/payments', paymentsRoutes);
router.use('/progress', progressRoutes);
router.use('/results', resultsRoutes);
router.use('/certificates', certificatesRoutes);
router.use('/work', workRoutes);
router.use('/materials', materialsRoutes);

export default router;