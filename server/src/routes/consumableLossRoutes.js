import express from 'express';
import { protect, authorize, requireAnyPermission, requirePermission } from '../middleware/authMiddleware.js';
import { ROLES } from '../config/roles.js';
import {
  assessConsumableLoss,
  closeConsumableLossReport,
  createConsumableLossReport,
  listConsumableLossReports,
  submitLossPaymentProof,
  verifyLossAtDepartment,
  verifyLossAtStore,
  verifyLossPayment,
} from '../controllers/consumableLossController.js';

const router = express.Router();
router.use(protect);
router.get('/', authorize(ROLES.REQUESTER, ROLES.STOREKEEPER, ROLES.HEAD, ROLES.PROPERTY_ADMIN, ROLES.ADMIN), requireAnyPermission('request.view_own', 'request.view_department', 'request.view', 'inventory.view'), listConsumableLossReports);
router.post('/', authorize(ROLES.REQUESTER), requirePermission('request.create'), createConsumableLossReport);
router.patch('/:id/store-verification', authorize(ROLES.STOREKEEPER), requirePermission('inventory.update'), verifyLossAtStore);
router.patch('/:id/supervisor-verification', authorize(ROLES.HEAD), requirePermission('request.view_department'), verifyLossAtDepartment);
router.patch('/:id/assessment', authorize(ROLES.ADMIN, ROLES.PROPERTY_ADMIN), requireAnyPermission('asset.manage', 'request.authorize'), assessConsumableLoss);
router.patch('/:id/payment-proof', authorize(ROLES.REQUESTER), requirePermission('request.view_own'), submitLossPaymentProof);
router.patch('/:id/payment-verification', authorize(ROLES.ADMIN, ROLES.PROPERTY_ADMIN), requireAnyPermission('asset.manage', 'request.authorize'), verifyLossPayment);
router.patch('/:id/close', authorize(ROLES.ADMIN, ROLES.PROPERTY_ADMIN), requireAnyPermission('asset.manage', 'request.authorize'), closeConsumableLossReport);

export default router;