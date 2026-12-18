import { Router } from 'express';
import {
  getCareerSettings,
  listCareerApplicants,
  listCareerRequests,
  updateCareerRequestStatus,
  updateCareerSettings,
} from '../../controllers/school/careerController.js';
import {
  awardCareerBid,
  completeCareerOpportunity,
  listCareerBids,
  listCareerPayouts,
  listCareerServiceRequests,
  markCareerPayoutPaid,
  updateCareerBidStatus,
  updateCareerListing,
} from '../../controllers/school/careerMarketplaceController.js';

const router = Router();

router.get('/settings', getCareerSettings);
router.patch('/settings', updateCareerSettings);
router.get('/applicants', listCareerApplicants);
router.get('/requests', listCareerRequests);
router.patch('/requests/:id/status', updateCareerRequestStatus);
router.get('/opportunities', listCareerServiceRequests);
router.patch('/opportunities/:id/listing', updateCareerListing);
router.get('/bids', listCareerBids);
router.patch('/bids/:id/status', updateCareerBidStatus);
router.patch('/bids/:id/award', awardCareerBid);
router.patch('/opportunities/:id/complete', completeCareerOpportunity);
router.get('/payouts', listCareerPayouts);
router.patch('/payouts/:id/paid', markCareerPayoutPaid);

export default router;
