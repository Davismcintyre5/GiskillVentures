import { Router } from 'express';
import uploadWorkFileMiddleware from '../../middleware/global/workFileUpload.js';
import {
  listAdminServices,
  createService,
  updateService,
  getServicePricing,
  updateServicePricing,
  listServiceRequests,
  assignServiceRequest,
  listAssignedServiceRequests,
  uploadAssignedServiceDeliverable,
  submitAssignedServiceWork,
  reviewServiceRequest,
} from '../../controllers/school/servicesController.js';

const router = Router();

router.get('/', listAdminServices);
router.post('/', createService);
router.get('/pricing', getServicePricing);
router.patch('/pricing', updateServicePricing);
router.get('/requests', listServiceRequests);
router.patch('/requests/:id/assign', assignServiceRequest);
router.patch('/requests/:id/review', reviewServiceRequest);
router.get('/assigned', listAssignedServiceRequests);
router.post('/requests/:id/submission/upload', uploadWorkFileMiddleware, uploadAssignedServiceDeliverable);
router.patch('/requests/:id/submission', submitAssignedServiceWork);
router.patch('/:id', updateService);

export default router;
