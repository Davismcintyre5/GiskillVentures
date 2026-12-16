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
import serviceRequestController from '../../controllers/school/servicesController.js';
import uploadWorkFileMiddleware from '../../middleware/global/workFileUpload.js';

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
router.get('/services/assigned', serviceRequestController.listAssignedServiceRequests);
router.post('/services/requests/:id/submission/upload', uploadWorkFileMiddleware, serviceRequestController.uploadAssignedServiceDeliverable);
router.patch('/services/requests/:id/submission', serviceRequestController.submitAssignedServiceWork);

export default router;