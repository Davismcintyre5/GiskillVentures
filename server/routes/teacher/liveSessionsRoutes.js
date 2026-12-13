import { Router } from 'express';
import { getMySessions, getSessionToken } from '../../controllers/teacher/liveSessionsController.js';

const router = Router();

router.get('/', getMySessions);
router.get('/:id/token', getSessionToken);

export default router;