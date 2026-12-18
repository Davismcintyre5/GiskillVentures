import { Router } from 'express';
import { listStudyAbroadMessages } from '../../controllers/school/studyAbroadController.js';

const router = Router();

router.get('/messages', listStudyAbroadMessages);

export default router;
