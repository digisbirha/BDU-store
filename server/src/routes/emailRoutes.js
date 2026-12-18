import express from 'express';
import { getEmailLogs, sendEmail } from '../controllers/emailController.js';
import { createRateLimiter } from '../middleware/rateLimitMiddleware.js';

const router = express.Router();
const emailSendLimiter = createRateLimiter({
  windowMs: 15 * 60 * 1000,
  max: 5,
  message: 'Too many email requests. Please wait before sending again.',
});
const emailLogsLimiter = createRateLimiter({
  windowMs: 60 * 1000,
  max: 60,
  message: 'Too many log requests. Please try again shortly.',
});

router.post('/send', emailSendLimiter, sendEmail);
router.get('/logs', emailLogsLimiter, getEmailLogs);

export default router;
