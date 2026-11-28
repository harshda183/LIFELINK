import {Router} from 'express';import {myDonorProfile,updateDonorProfile} from '../controllers/donorController.js';import {protect,allowRoles} from '../middleware/auth.js';
const r=Router();r.use(protect,allowRoles('donor'));r.get('/me',myDonorProfile);r.patch('/me',updateDonorProfile);export default r;
