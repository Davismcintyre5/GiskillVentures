import { Router } from 'express';
import { getMaintenanceState } from '../../controllers/public/maintenanceController.js';

const router = Router();
router.get('/', getMaintenanceState);

export default router;