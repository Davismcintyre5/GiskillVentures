import { Router } from 'express';
import { getProgress } from '../../controllers/trainee/progressController.js';

const router = Router();

router.get('/', getProgress);

export default router;