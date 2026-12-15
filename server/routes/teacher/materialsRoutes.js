import { Router } from 'express';
import uploadCourseMaterialFile from '../../middleware/global/courseMaterialUpload.js';
import {
  listMaterials,
  createMaterial,
  updateMaterial,
  deleteMaterial,
} from '../../controllers/teacher/materialsController.js';

const router = Router();

router.get('/', listMaterials);
router.post('/', uploadCourseMaterialFile, createMaterial);
router.patch('/:id', uploadCourseMaterialFile, updateMaterial);
router.delete('/:id', deleteMaterial);

export default router;
