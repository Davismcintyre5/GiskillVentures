import { Router } from 'express';
import schoolRoutes from './schoolRoutes.js';
import coursesRoutes from './coursesRoutes.js';
import applyRoutes from './applyRoutes.js';
import contactRoutes from './contactRoutes.js';
import legalRoutes from './legalRoutes.js';
import maintenanceRoutes from './maintenanceRoutes.js';
import applicantsRoutes from './applicantsRoutes.js';
import admitOnlineRoutes from './admitOnlineRoutes.js'; // <-- Add
import paymentMethodsRoutes from './paymentMethodsRoutes.js';
import certificatesRoutes from './certificatesRoutes.js';
import servicesRoutes from './servicesRoutes.js';
import sponsorshipsRoutes from './sponsorshipsRoutes.js';

const router = Router();

router.use('/maintenance', maintenanceRoutes);
router.use('/school', schoolRoutes);
router.use('/courses', coursesRoutes);
router.use('/apply', applyRoutes);
router.use('/contact', contactRoutes);
router.use('/legal', legalRoutes);
router.use('/applicants', applicantsRoutes);
router.use('/admit-online', admitOnlineRoutes); // <-- Add
router.use('/payment-methods', paymentMethodsRoutes);
router.use('/certificates', certificatesRoutes);
router.use('/services', servicesRoutes);
router.use('/sponsorships', sponsorshipsRoutes);

export default router;