import mongoose from 'mongoose';
const placeReviewSchema = new mongoose.Schema({
  placeId: { type: String, required: true, trim: true, index: true },
  placeName: { type: String, required: true, trim: true, maxlength: 140 },
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  rating: { type: Number, required: true, min: 1, max: 5 },
  comment: { type: String, required: true, trim: true, minlength: 8, maxlength: 600 }
}, { timestamps: true });
placeReviewSchema.index({ placeId: 1, createdAt: -1 });
placeReviewSchema.index({ placeId: 1, user: 1 }, { unique: true });
export default mongoose.model('PlaceReview', placeReviewSchema);
