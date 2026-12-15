import { Router } from 'express';
import { listStudyMaterials } from '../../controllers/trainee/materialsController.js';

const router = Router();

router.get('/', listStudyMaterials);

export default router;
