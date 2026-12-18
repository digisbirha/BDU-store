import express from 'express';
import {
  deleteNewsletterSubscriber,
  getNewsletterSubscribers,
  sendNewsletterCampaign,
  subscribeToNewsletter,
} from '../controllers/newsletterController.js';
import { protect, authorize, requirePermission } from '../middleware/authMiddleware.js';
import { ROLES } from '../config/roles.js';

const router = express.Router();

router.get('/', protect, authorize(ROLES.ADMIN), requirePermission('user.manage'), getNewsletterSubscribers);
router.post('/send', protect, authorize(ROLES.ADMIN), requirePermission('user.manage'), sendNewsletterCampaign);
router.delete('/:subscriberId', protect, authorize(ROLES.ADMIN), requirePermission('user.manage'), deleteNewsletterSubscriber);
router.post('/', subscribeToNewsletter);

export default router;