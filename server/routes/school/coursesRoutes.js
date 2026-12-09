import { Router } from 'express';
import { listCourses, createCourse, updateCourse } from '../../controllers/school/coursesController.js';

const router = Router();

router.get('/', listCourses);
router.post('/', createCourse);
router.patch('/:id', updateCourse);

export default router;