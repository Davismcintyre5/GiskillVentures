import { Router } from 'express';
import { getLiveSessionToken } from '../../controllers/trainee/liveSessionsController.js';

const router = Router();

router.get('/:id/join', getLiveSessionToken);

export default router;