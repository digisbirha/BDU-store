import express from 'express';
import { recordTransaction, listTransactions, getTransactionHistory } from '../controllers/transactionController.js';
import authMiddleware from '../middleware/authMiddleware.js';
import { authorize, requireAnyPermission, requirePermission } from '../middleware/authMiddleware.js';
import { ROLES } from '../config/roles.js';

const router = express.Router();

router.use(authMiddleware);

router.post('/', authorize(ROLES.CLERK, ROLES.ADMIN), requireAnyPermission('transaction.record', 'inventory.manage'), recordTransaction);
router.get('/', authorize(ROLES.CLERK, ROLES.STOREKEEPER, ROLES.PROPERTY_ADMIN, ROLES.ADMIN), requireAnyPermission('transaction.record', 'inventory.view', 'report.view'), listTransactions);
router.get('/:itemId', authorize(ROLES.CLERK, ROLES.STOREKEEPER, ROLES.PROPERTY_ADMIN, ROLES.ADMIN), requireAnyPermission('transaction.record', 'inventory.view', 'report.view'), getTransactionHistory);

export default router;
