import express from 'express';
import { clerkAssistant, multimodalAssistantHandler, operationsAssistant, operationsAssistantAccess, propertyAdminAssistant } from '../controllers/aiController.js';
import { protect } from '../middleware/authMiddleware.js';
import multer from 'multer';
import { getAssistantAttachmentKind, MAX_ASSISTANT_ATTACHMENT_BYTES } from '../services/assistantAttachments.js';

const router = express.Router();
const assistantUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_ASSISTANT_ATTACHMENT_BYTES, files: 1, fields: 1, parts: 2 },
  fileFilter: (req, file, done) => done(null, Boolean(getAssistantAttachmentKind(file))),
}).single('file');

router.use(protect);

router.post('/property-admin', ...propertyAdminAssistant);
router.post('/clerk', ...clerkAssistant);
router.post('/operations', ...operationsAssistant);
router.post('/operations/multimodal', ...operationsAssistantAccess, assistantUpload, multimodalAssistantHandler);

export default router;
