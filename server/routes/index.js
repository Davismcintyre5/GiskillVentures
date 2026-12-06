import { Router } from 'express';

import authRoutes from './auth/index.js';
import publicRoutes from './public/index.js';
import schoolRoutes from './school/index.js';
import teacherRoutes from './teacher/index.js';
import studentRoutes from './student/index.js';
import webhookRoutes from './webhooks/index.js';

const router = Router();

router.use('/auth', authRoutes);
router.use('/public', publicRoutes);
router.use('/school', schoolRoutes);
router.use('/teacher', teacherRoutes);
router.use('/student', studentRoutes);
router.use('/webhooks', webhookRoutes);

export default router;