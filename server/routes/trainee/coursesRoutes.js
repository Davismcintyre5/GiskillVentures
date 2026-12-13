import { Router } from 'express';
import { getMyCourses } from '../../controllers/trainee/coursesController.js';

const router = Router();

router.get('/', getMyCourses);

export default router;