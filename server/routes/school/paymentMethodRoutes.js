import { Router } from 'express';
import { listMethods, createMethod, updateMethod } from '../../controllers/school/paymentMethodController.js';

const router = Router();

router.get('/', listMethods);
router.post('/', createMethod);
router.patch('/:id', updateMethod);

export default router;