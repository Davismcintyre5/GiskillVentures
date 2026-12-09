import { Router } from 'express';
import requireAdminOrAbove from '../../middleware/admin/requireAdminOrAbove.js';
import requireSuperAdmin from '../../middleware/admin/requireSuperAdmin.js';
import requireAccountant from '../../middleware/staff/requireAccountant.js';

import schoolRoutes from './schoolRoutes.js';
import systemSettingsRoutes from './systemSettingsRoutes.js';
import usersRoutes from './usersRoutes.js';
import paymentMethodRoutes from './paymentMethodRoutes.js';
import legalRoutes from './legalRoutes.js';
import coursesRoutes from './coursesRoutes.js';
import modulesRoutes from './modulesRoutes.js';
import lessonsRoutes from './lessonsRoutes.js';
import staffRoutes from './staffRoutes.js';
import traineesRoutes from './traineesRoutes.js';
import applicantsRoutes from './applicantsRoutes.js';
import feesRoutes from './feesRoutes.js';
import paymentsRoutes from './paymentsRoutes.js';
import assessmentsRoutes from './assessmentsRoutes.js';
import certificatesRoutes from './certificatesRoutes.js';
import analyticsRoutes from './analyticsRoutes.js';
import backupRoutes from './backupRoutes.js';

const router = Router();

router.use('/analytics', requireAccountant, analyticsRoutes);
router.use('/payment-methods', requireAccountant, paymentMethodRoutes);
router.use(requireAdminOrAbove);

router.use('/school', schoolRoutes);
router.use('/settings', systemSettingsRoutes);
router.use('/users', usersRoutes);
router.use('/legal', legalRoutes);
router.use('/courses', coursesRoutes);
router.use('/modules', modulesRoutes);
router.use('/lessons', lessonsRoutes);
router.use('/staff', staffRoutes);
router.use('/trainees', traineesRoutes);
router.use('/applicants', applicantsRoutes);
router.use('/fees', feesRoutes);
router.use('/payments', paymentsRoutes);
router.use('/assessments', assessmentsRoutes);
router.use('/certificates', certificatesRoutes);
router.use('/backup', requireSuperAdmin, backupRoutes);

export default router;