import { Router } from 'express';
import { getMyCourses, getCourseDetail } from '../../controllers/teacher/coursesController.js';

const router = Router();

router.get('/', getMyCourses);
router.get('/:id', getCourseDetail);

export default router;