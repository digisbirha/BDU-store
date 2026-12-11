import express from 'express';
import { login, register, logout, getMe, updateMe, changePassword, requestPasswordReset, resetPassword, startGoogleLogin, googleCallback, exchangeGoogleCode } from '../controllers/authController.js';
import { protect } from '../middleware/authMiddleware.js';
import { authRateLimiter } from '../middleware/rateLimitMiddleware.js';

const router = express.Router();

router.post('/login', authRateLimiter, login);
router.get('/google', startGoogleLogin);
router.get('/google/callback', googleCallback);
router.post('/google/exchange', authRateLimiter, exchangeGoogleCode);
router.post('/register', authRateLimiter, register);
router.post('/forgot-password', authRateLimiter, requestPasswordReset);
router.post('/reset-password', authRateLimiter, resetPassword);
router.post('/logout', protect, logout);
router.get('/me', protect, getMe);
router.patch('/me', protect, updateMe);
router.patch('/change-password', protect, changePassword);

export default router;