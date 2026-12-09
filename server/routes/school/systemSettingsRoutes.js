import { Router } from 'express';
import { getSettings, updateSettings, updateMaintenance } from '../../controllers/school/systemSettingsController.js';
import requireSuperAdmin from '../../middleware/admin/requireSuperAdmin.js';

const router = Router();

router.get('/', getSettings);
router.patch('/', updateSettings);
router.patch('/maintenance', requireSuperAdmin, updateMaintenance);

export default router;