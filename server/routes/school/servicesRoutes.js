import { Router } from 'express';
import { uploadServiceWorkFile } from '../../middleware/global/serviceRequestFileUpload.js';
import {
  listAdminServices,
  createService,
  updateService,
  getServicePricing,
  updateServicePricing,
  listServiceRequests,
  listServiceEarnings,
  assignServiceRequest,
  listAssignedServiceRequests,
  uploadAssignedServiceDeliverable,
  submitAssignedServiceWork,
  reviewServiceRequest,
  reviewServiceRequestFeedback,
} from '../../controllers/school/servicesController.js';

const router = Router();

router.get('/', listAdminServices);
router.post('/', createService);
router.get('/pricing', getServicePricing);
router.patch('/pricing', updateServicePricing);
router.get('/requests', listServiceRequests);
router.get('/earnings', listServiceEarnings);
router.patch('/requests/:id/assign', assignServiceRequest);
router.patch('/requests/:id/review', reviewServiceRequest);
router.patch('/requests/:id/feedback/:feedbackId', reviewServiceRequestFeedback);
router.get('/assigned', listAssignedServiceRequests);
router.post('/requests/:id/submission/upload', uploadServiceWorkFile, uploadAssignedServiceDeliverable);
router.patch('/requests/:id/submission', submitAssignedServiceWork);
router.patch('/:id', updateService);

export default router;
