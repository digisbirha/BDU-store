import express from 'express';
import { protect, authorize, requireAnyPermission, requirePermission } from '../middleware/authMiddleware.js';
import { ROLES } from '../config/roles.js';
import { listAssets, getAsset, createAsset, assignAsset, acknowledgeAssetReceipt, updateAssetCondition, retireAsset, transferAsset, reportLostAsset, listLostAssetCases, recoverLostAsset, updateLostAssetCase } from '../controllers/assetController.js';
import { createAssetReturnRequest, listAssetReturns, receiveAssetReturn, verifyAssetReturn } from '../controllers/assetReturnController.js';

const router = express.Router();
const assetOperators = [ROLES.ADMIN, ROLES.PROPERTY_ADMIN];

router.use(protect);
router.get('/', authorize(ROLES.ADMIN, ROLES.HEAD, ROLES.PROPERTY_ADMIN, ROLES.STOREKEEPER, ROLES.REQUESTER), listAssets);
router.get('/lost-cases', authorize(ROLES.ADMIN, ROLES.HEAD, ROLES.PROPERTY_ADMIN), listLostAssetCases);
router.patch('/lost-cases/:caseId', authorize(ROLES.ADMIN, ROLES.PROPERTY_ADMIN), requirePermission('asset.manage'), updateLostAssetCase);
router.get('/returns', authorize(ROLES.REQUESTER, ROLES.STOREKEEPER, ROLES.CLERK), requireAnyPermission('request.view_own', 'request.view_assigned', 'request.verify'), listAssetReturns);
router.patch('/returns/:returnId/receive', authorize(ROLES.STOREKEEPER), requirePermission('inventory.update'), receiveAssetReturn);
router.patch('/returns/:returnId/verify', authorize(ROLES.CLERK), requirePermission('request.verify'), verifyAssetReturn);
router.post('/:id/return-requests', authorize(ROLES.REQUESTER), requirePermission('request.view_own'), createAssetReturnRequest);
router.get('/:id', authorize(ROLES.ADMIN, ROLES.HEAD, ROLES.PROPERTY_ADMIN, ROLES.STOREKEEPER, ROLES.REQUESTER), getAsset);
router.post('/', authorize(...assetOperators), requirePermission('asset.manage'), createAsset);
router.post('/assign', authorize(ROLES.ADMIN, ROLES.PROPERTY_ADMIN, ROLES.STOREKEEPER), requireAnyPermission('asset.manage', 'asset.issue'), assignAsset);
router.patch('/:id/receipt', authorize(ROLES.REQUESTER), acknowledgeAssetReceipt);
router.patch('/:id/condition', authorize(ROLES.ADMIN, ROLES.PROPERTY_ADMIN, ROLES.STOREKEEPER), requireAnyPermission('asset.manage', 'asset.issue'), updateAssetCondition);
router.patch('/:id/retire', authorize(ROLES.ADMIN, ROLES.PROPERTY_ADMIN), requirePermission('asset.manage'), retireAsset);
router.patch('/:id/transfer', authorize(ROLES.ADMIN, ROLES.PROPERTY_ADMIN), requirePermission('asset.manage'), transferAsset);
router.post('/:id/lost', authorize(ROLES.ADMIN, ROLES.HEAD, ROLES.PROPERTY_ADMIN, ROLES.STOREKEEPER, ROLES.REQUESTER), requireAnyPermission('asset.manage', 'asset.issue', 'request.view_own'), reportLostAsset);
router.patch('/:id/recover', authorize(ROLES.ADMIN, ROLES.PROPERTY_ADMIN), requirePermission('asset.manage'), recoverLostAsset);

export default router;
