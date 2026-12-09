import { Router } from 'express';
import { listStaff, createStaff, toggleStaffStatus, deleteStaff } from '../../controllers/school/staffController.js';

const router = Router();

router.get('/', listStaff);
router.post('/', createStaff);
router.patch('/:id/toggle', toggleStaffStatus);
router.delete('/:id', deleteStaff);

export default router;