import { Router } from 'express';
import { getSchool, updateSchool, uploadBrandAsset } from '../../controllers/school/schoolController.js';
import { uploadBrandAssetFile } from '../../middleware/school/brandAssetUpload.js';

const router = Router();

router.get('/', getSchool);
router.patch('/', updateSchool);
router.post('/assets/:assetKey', uploadBrandAssetFile, uploadBrandAsset);

export default router;