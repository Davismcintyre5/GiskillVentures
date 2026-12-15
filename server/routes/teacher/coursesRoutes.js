import { Router } from 'express';
import {
  getMyCourses,
  getCourseDetail,
  getCourseTrainees,
  getCourseAssessment,
  markLessonComplete,
  unmarkLessonComplete,
} from '../../controllers/teacher/coursesController.js';

const router = Router();

router.get('/', getMyCourses);
router.get('/:id', getCourseDetail);
router.get('/:id/trainees', getCourseTrainees);
router.get('/:courseId/trainees/:traineeId/assessment', getCourseAssessment);
router.post('/:courseId/lessons/:lessonId/complete', markLessonComplete);
router.post('/:courseId/lessons/:lessonId/uncomplete', unmarkLessonComplete);

export default router;