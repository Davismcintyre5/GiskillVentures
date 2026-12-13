import { Router } from 'express';
import { getProfile, updateProfile } from '../../controllers/teacher/profileController.js';

const router = Router();

router.get('/', getProfile);
router.patch('/', updateProfile);

export default router;