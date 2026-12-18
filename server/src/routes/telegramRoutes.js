import express from 'express';
import { getTelegramLogs, sendTelegram } from '../controllers/telegramController.js';
import { createRateLimiter } from '../middleware/rateLimitMiddleware.js';

const router = express.Router();
const telegramSendLimiter = createRateLimiter({
  windowMs: 15 * 60 * 1000,
  max: 5,
  message: 'Too many Telegram requests. Please wait before sending again.',
});
const telegramLogsLimiter = createRateLimiter({
  windowMs: 60 * 1000,
  max: 60,
  message: 'Too many log requests. Please try again shortly.',
});

router.post('/send', telegramSendLimiter, sendTelegram);
router.get('/logs', telegramLogsLimiter, getTelegramLogs);

export default router;
