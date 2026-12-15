import { Router } from 'express';
import { listCourses, createCourse, updateCourse, deleteCourse } from '../../controllers/school/coursesController.js';

const router = Router();

router.get('/', listCourses);
router.post('/', createCourse);
router.patch('/:id', updateCourse);
router.delete('/:id', deleteCourse);

export default router;