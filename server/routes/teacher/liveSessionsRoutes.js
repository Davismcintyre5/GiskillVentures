import { Router } from 'express';
import {
  createSession,
  endSession,
  getMySessions,
  getSessionDetails,
  getSessionToken,
  startSession,
} from '../../controllers/teacher/liveSessionsController.js';

const router = Router();

router.get('/', getMySessions);
router.post('/', createSession);
router.post('/:id/start', startSession);
router.post('/:id/end', endSession);
router.get('/:id/token', getSessionToken);
router.get('/:id', getSessionDetails);

export default router;