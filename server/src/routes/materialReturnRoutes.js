import express from 'express';
import { protect, authorize, requireAnyPermission, requirePermission } from '../middleware/authMiddleware.js';
import { ROLES } from '../config/roles.js';
import { createMaterialReturn, listMaterialReturns, receiveMaterialReturn, verifyMaterialReturn } from '../controllers/materialReturnController.js';

const router = express.Router();
router.use(protect);
router.get('/', authorize(ROLES.REQUESTER, ROLES.STOREKEEPER, ROLES.CLERK), requireAnyPermission('request.view_own', 'request.view_assigned', 'request.verify'), listMaterialReturns);
router.post('/', authorize(ROLES.REQUESTER), requirePermission('request.create'), createMaterialReturn);
router.patch('/:id/receive', authorize(ROLES.STOREKEEPER), requirePermission('inventory.update'), receiveMaterialReturn);
router.patch('/:id/verify', authorize(ROLES.CLERK), requirePermission('request.verify'), verifyMaterialReturn);

export default router;