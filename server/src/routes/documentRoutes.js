import express from 'express';
import { uploadDocument, getDocuments, getMyDocuments, downloadDocument, generateIssueDocument } from '../controllers/documentController.js';
import authMiddleware from '../middleware/authMiddleware.js';
import { authorize, requireAnyPermission, requirePermission } from '../middleware/authMiddleware.js';
import { ROLES } from '../config/roles.js';
import { upload } from '../middleware/uploadMiddleware.js';
import { validateUploadedFile } from '../middleware/uploadSecurityMiddleware.js';

const router = express.Router();

router.use(authMiddleware);
router.get('/mine', authorize(ROLES.CLERK, ROLES.ADMIN, ROLES.PROPERTY_ADMIN), requirePermission('document.manage'), getMyDocuments);
router.get('/:id/download', authorize(ROLES.REQUESTER, ROLES.HEAD, ROLES.CLERK, ROLES.STOREKEEPER, ROLES.PROPERTY_ADMIN, ROLES.ADMIN), downloadDocument);
router.post('/generate', authorize(ROLES.CLERK, ROLES.ADMIN, ROLES.PROPERTY_ADMIN, ROLES.STOREKEEPER), requireAnyPermission('document.manage', 'inventory.issue'), generateIssueDocument);

router.post('/', authorize(ROLES.REQUESTER, ROLES.CLERK, ROLES.ADMIN), requireAnyPermission('document.manage', 'request.create', 'audit.view'), upload.single('document'), validateUploadedFile, uploadDocument);
router.get('/', authorize(ROLES.CLERK, ROLES.REQUESTER, ROLES.HEAD, ROLES.STOREKEEPER, ROLES.PROPERTY_ADMIN, ROLES.ADMIN), requireAnyPermission('document.manage', 'request.view_own', 'request.view_department', 'inventory.view', 'request.view', 'audit.view'), getDocuments);

export default router;
