import express from 'express';
import { clerkAssistant, multimodalAssistant, operationsAssistant, propertyAdminAssistant } from '../controllers/aiController.js';
import { protect } from '../middleware/authMiddleware.js';
import multer from 'multer';

const router = express.Router();

router.use(protect);

router.post('/property-admin', ...propertyAdminAssistant);
router.post('/clerk', ...clerkAssistant);
router.post('/operations', ...operationsAssistant);
router.post('/operations/multimodal', multer({ storage: multer.memoryStorage(), limits: { fileSize: 15 * 1024 * 1024 } }).single('file'), ...multimodalAssistant);

export default router;
