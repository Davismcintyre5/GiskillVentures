import { Router } from 'express';
import { getMyCourses, getMyCourse } from '../../controllers/trainee/coursesController.js';

const router = Router();

router.get('/', getMyCourses);
router.get('/:id', getMyCourse);

export default router;