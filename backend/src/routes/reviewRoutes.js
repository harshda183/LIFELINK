import { Router } from 'express';
import { protect } from '../middleware/auth.js';
import { createPlaceReview, listPlaceReviews } from '../controllers/reviewController.js';
const router = Router();
router.get('/:placeId', listPlaceReviews);
router.post('/', protect, createPlaceReview);
export default router;
