import { Router } from 'express';
import { getHealth } from '../../controllers/school/healthController.js';

const router = Router();

router.get('/', getHealth);

export default router;