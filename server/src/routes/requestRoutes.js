import express from 'express';
import { protect, authorize, requireAnyPermission, requirePermission, restrictToDepartment } from '../middleware/authMiddleware.js';
import { ROLES } from '../config/roles.js';
import {
  createRequest,
  getRequestById,
  getMyRequests,
  getHeadRequests,
  getClerkQueue,
  getClerkHistory,
  getStorekeeperQueue,
  getPropertyAdminQueue,
  verifyRequest,
  returnRequestForCorrection,
  approveOrRejectRequest,
  authorizeRequest,
  assignClerk,
  markReadyForDispatch,
  issueItemsAndDeductStock,
  updateRequest,
  submitRequest,
  cancelRequest,
  acknowledgeRequestReceipt,
} from '../controllers/requestController.js';

const router = express.Router();

// Apply base JWT verification to all routes
router.use(protect);

// 1. Requesters create store requisitions
router.post('/', authorize(ROLES.REQUESTER), requirePermission('request.create'), createRequest);
router.patch('/:id', authorize(ROLES.REQUESTER), requirePermission('request.create'), updateRequest);
router.patch('/:id/submit', authorize(ROLES.REQUESTER), requirePermission('request.create'), submitRequest);
router.patch('/:id/cancel', authorize(ROLES.REQUESTER), requirePermission('request.cancel_own'), cancelRequest);
router.patch('/:id/receipt', authorize(ROLES.REQUESTER), requirePermission('request.view_own'), acknowledgeRequestReceipt);
router.get('/my-requests', authorize(ROLES.REQUESTER), requirePermission('request.view_own'), getMyRequests);
router.get('/head-requests', authorize(ROLES.HEAD), requirePermission('request.view_department'), getHeadRequests);
router.get('/clerk-queue', authorize(ROLES.CLERK), requirePermission('request.view_assigned'), getClerkQueue);
router.get('/clerk-history', authorize(ROLES.CLERK), requirePermission('request.view_assigned'), getClerkHistory);
router.get('/storekeeper-queue', authorize(ROLES.STOREKEEPER), requirePermission('request.view_assigned'), getStorekeeperQueue);
router.get('/property-admin-queue', authorize(ROLES.PROPERTY_ADMIN, ROLES.ADMIN), requireAnyPermission('request.view', 'request.authorize'), getPropertyAdminQueue);
router.patch('/:id/verify', authorize(ROLES.CLERK), requirePermission('request.verify'), verifyRequest);
router.patch('/:id/return-correction', authorize(ROLES.CLERK), requirePermission('request.verify'), returnRequestForCorrection);
router.get('/:id', authorize(ROLES.REQUESTER, ROLES.HEAD, ROLES.PROPERTY_ADMIN, ROLES.CLERK, ROLES.STOREKEEPER, ROLES.ADMIN), getRequestById);

// 2. Department Heads approve requests (Scoped to their department)
router.patch(
  '/:id/approve',
  authorize(ROLES.HEAD),
  requirePermission('request.approve'),
  restrictToDepartment,
  approveOrRejectRequest
);

router.patch('/:id/authorize', authorize(ROLES.PROPERTY_ADMIN), requirePermission('request.authorize'), authorizeRequest);

// 3. Property Administrators assign Store Clerks
router.patch('/:id/assign', authorize(ROLES.PROPERTY_ADMIN), requirePermission('request.assign'), assignClerk);

router.patch('/:id/ready', authorize(ROLES.STOREKEEPER), requirePermission('request.view_assigned'), markReadyForDispatch);

// 4. Storekeepers perform item issuance & atomic inventory deduction
router.post('/:id/issue', authorize(ROLES.STOREKEEPER), requirePermission('inventory.issue'), issueItemsAndDeductStock);

export default router;