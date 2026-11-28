import PlaceReview from '../models/PlaceReview.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const listPlaceReviews = asyncHandler(async (req, res) => {
  const reviews = await PlaceReview.find({ placeId: req.params.placeId })
    .sort({ createdAt: -1 }).limit(50).populate('user', 'name');
  res.json({ success: true, reviews });
});

export const createPlaceReview = asyncHandler(async (req, res) => {
  const { placeId, placeName, rating, comment } = req.body;
  if (!placeId || !placeName || !comment || String(comment).trim().length < 8) {
    return res.status(400).json({ success: false, message: 'Place, rating and a useful comment of at least 8 characters are required.' });
  }
  const numericRating = Number(rating);
  if (!Number.isInteger(numericRating) || numericRating < 1 || numericRating > 5) {
    return res.status(400).json({ success: false, message: 'Rating must be between 1 and 5.' });
  }
  const review = await PlaceReview.findOneAndUpdate(
    { placeId: String(placeId), user: req.user._id },
    { $set: { placeName: String(placeName).slice(0, 140), rating: numericRating, comment: String(comment).trim().slice(0, 600) } },
    { new: true, upsert: true, runValidators: true, setDefaultsOnInsert: true }
  ).populate('user', 'name');
  res.status(201).json({ success: true, review });
});
