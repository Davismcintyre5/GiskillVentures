import { Router } from 'express';
import authRoutes from './auth/index.js';
import publicRoutes from './public/index.js';
import schoolRoutes from './school/index.js';
import teacherRoutes from './teacher/index.js';
import traineeRoutes from './trainee/index.js';
import traineeAuthRoutes from './trainee/authRoutes.js'; 
import careerRoutes from './career/index.js';
import webhookRoutes from './webhooks/index.js';
import healthRoutes from './school/healthRoutes.js';

import authenticate from '../middleware/global/authenticate.js';
import { maintenance } from '../middleware/global/maintenance.js';
import nexguard from '../middleware/global/nexguard.js';
import requireTrainer from '../middleware/staff/requireTrainer.js';
import requireTrainee from '../middleware/staff/requireTrainee.js';

const router = Router();

router.use('/school/health', healthRoutes);
router.use('/auth', nexguard, authRoutes);
router.use('/public', nexguard, publicRoutes);
router.use('/trainee/auth', nexguard, traineeAuthRoutes);
router.use('/career', nexguard, careerRoutes);

router.use('/school', authenticate, maintenance('staff'), schoolRoutes);
router.use('/teacher', authenticate, maintenance('staff'), requireTrainer, teacherRoutes);
router.use('/trainee', authenticate, maintenance('trainee'), requireTrainee, traineeRoutes);
router.use('/webhooks', webhookRoutes);

export default router;