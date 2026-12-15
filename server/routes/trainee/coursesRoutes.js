import { Router } from 'express';
import { getMyCourses, getCourseDetail, getLesson } from '../../controllers/trainee/coursesController.js';

const router = Router();

router.get('/', getMyCourses);
router.get('/:id', getCourseDetail);
router.get('/:courseId/lessons/:lessonId', getLesson);

export default router;