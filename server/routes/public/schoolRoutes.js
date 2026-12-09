import { Router } from 'express';
import { getPublicSchool } from '../../controllers/public/schoolController.js';

const router = Router();
router.get('/', getPublicSchool);

export default router;