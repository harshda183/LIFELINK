import {Router} from 'express';
import {protect,allowRoles} from '../middleware/auth.js';
import {getInventory,saveInventory} from '../controllers/inventoryController.js';
const r=Router();r.use(protect,allowRoles('hospital'));r.get('/',getInventory);r.put('/',saveInventory);export default r;
