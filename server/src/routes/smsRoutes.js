import express from 'express';
import { getSmsLogs, sendSms } from '../controllers/smsController.js';
import { createRateLimiter } from '../middleware/rateLimitMiddleware.js';

const router = express.Router();
const smsSendLimiter = createRateLimiter({
  windowMs: 15 * 60 * 1000,
  max: 5,
  message: 'Too many SMS requests. Please wait before sending again.',
});
const smsLogsLimiter = createRateLimiter({
  windowMs: 60 * 1000,
  max: 60,
  message: 'Too many log requests. Please try again shortly.',
});

router.post('/send', smsSendLimiter, sendSms);
router.get('/logs', smsLogsLimiter, getSmsLogs);

export default router;
