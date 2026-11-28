import {Router} from 'express';import {protect,allowRoles} from '../middleware/auth.js';import {myNotifications,markNotificationRead} from '../controllers/notificationController.js';
const r=Router();r.use(protect,allowRoles('donor'));r.get('/',myNotifications);r.patch('/:id/read',markNotificationRead);export default r;
