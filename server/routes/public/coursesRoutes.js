import { Router } from 'express';
import {
  downloadPublicCourseDocument,
  listPublicCourses,
  getPublicCourseBySlug,
} from '../../controllers/public/coursesController.js';

const router = Router();
router.get('/', listPublicCourses);
router.get('/downloads/:type', downloadPublicCourseDocument);
router.get('/:slug', getPublicCourseBySlug);

export default router;