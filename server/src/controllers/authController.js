import User from '../models/User.js';
import crypto from 'crypto';
import bcryptjs from 'bcryptjs';
import nodemailer from 'nodemailer';
import { OAuth2Client } from 'google-auth-library';
import { ROLES } from '../config/roles.js';
import { USER_STATUSES } from '../constants/statuses.js';
import { getAuthCookieDurationMs, signAuthToken } from '../config/auth.js';
import { getSystemSetting } from '../services/systemSettingsService.js';

const resetResponse = 'If an active university account matches that email, password reset instructions have been sent.';
const AUTH_COOKIE = 'token';
const googleStates = new Map();
const googleExchangeCodes = new Map();

const getGoogleConfig = () => ({
  clientId: process.env.GOOGLE_CLIENT_ID?.trim(),
  clientSecret: process.env.GOOGLE_CLIENT_SECRET?.trim(),
  redirectUri: (process.env.GOOGLE_REDIRECT_URI?.trim() || `http://localhost:${process.env.PORT || 5000}/api/auth/google/callback`),
});

const getGoogleClient = () => new OAuth2Client(
  getGoogleConfig().clientId,
  getGoogleConfig().clientSecret,
  getGoogleConfig().redirectUri,
);

const getClientUrl = () => (process.env.CLIENT_URL || 'http://localhost:5173').replace(/\/$/, '');

const redirectGoogleError = (res, code) => res.redirect(`${getClientUrl()}/login?google_error=${encodeURIComponent(code)}`);

const getAuthCookieOptions = (maxAgeMs = null) => ({
  httpOnly: true,
  secure: process.env.NODE_ENV === 'production',
  sameSite: 'lax',
  path: '/',
  ...(maxAgeMs === null ? {
    expires: new Date(Date.now() + (parseInt(process.env.JWT_COOKIE_EXPIRE, 10) || 1) * 24 * 60 * 60 * 1000),
  } : { maxAge: maxAgeMs }),
});

const sendResetEmail = async (user, rawToken, language = 'en') => {
  if (!process.env.SMTP_HOST || !process.env.SMTP_USER || !process.env.SMTP_PASSWORD) {
    throw new Error('Password reset email is not configured.');
  }

  const transport = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: Number(process.env.SMTP_PORT || 587),
    secure: process.env.SMTP_SECURE === 'true',
    auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASSWORD },
  });
  const resetUrl = `${process.env.CLIENT_URL || 'http://localhost:5173'}/reset-password?token=${rawToken}`;
  const isAmharic = language === 'am';
  await transport.sendMail({
    from: process.env.SMTP_FROM || process.env.SMTP_USER,
    to: user.email,
    subject: isAmharic ? 'የBDU Smart Store የይለፍ ቃል ማስጀመሪያ' : 'BDU Smart Store password reset',
    text: isAmharic
      ? `የBDU Smart Store የይለፍ ቃልዎን በዚህ አገናኝ ያስጀምሩ። አገናኙ በ15 ደቂቃ ውስጥ ያበቃል፦ ${resetUrl}`
      : `Reset your BDU Smart Store password using this link. It expires in 15 minutes: ${resetUrl}`,
  });
};

/**
 * Helper: Generate JWT Token
 */
/**
 * Helper: Send JWT Token via HTTP-Only Cookie + JSON Payload
 */
const sendTokenResponse = (user, statusCode, res) => {
  const token = signAuthToken(user);
  const cookieDurationMs = getAuthCookieDurationMs(user);

  // Strip password field before sending response
  user.password = undefined;

  res
    .status(statusCode)
    .cookie(AUTH_COOKIE, token, getAuthCookieOptions(cookieDurationMs))
    .json({
      success: true,
      token,
      user: {
        _id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        department: user.department,
        permissions: user.permissions,
        status: user.status || (user.isActive ? USER_STATUSES.ACTIVE : USER_STATUSES.SUSPENDED),
        employeeId: user.employeeId,
        isActive: user.isActive,
      },
    });
};

/**
 * @desc    Authenticate User & Issue JWT Cookie
 * @route   POST /api/auth/login
 * @access  Public
 */
export const login = async (req, res) => {
  try {
    const email = req.body.email?.trim().toLowerCase();
    const password = req.body.password;

    // 1. Validate Input
    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: 'Please provide both email address and password.',
      });
    }

    // 2. Fetch User & explicit password field selection
    const user = await User.findOne({ email }).select('+password');
    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'Invalid university credentials.',
      });
    }

    // 3. Verify Account Active Status
    if (!user.isActive || (user.status && user.status !== USER_STATUSES.ACTIVE)) {
      return res.status(403).json({
        success: false,
        message: 'Your account is deactivated. Contact the System Administrator.',
      });
    }

    // 4. Verify Password Match
    const isMatch = await user.matchPassword(password);
    if (!isMatch) {
      return res.status(401).json({
        success: false,
        message: 'Invalid university credentials.',
      });
    }

    user.lastLogin = new Date();
    await user.save({ validateBeforeSave: false });

    // 5. Send Token in Cookie + Response
    sendTokenResponse(user, 200, res);
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const startGoogleLogin = (req, res) => {
  const googleConfig = getGoogleConfig();
  if (!googleConfig.clientId || !googleConfig.clientSecret) {
    return redirectGoogleError(res, 'not_configured');
  }

  const state = crypto.randomBytes(32).toString('hex');
  googleStates.set(state, Date.now() + 10 * 60 * 1000);
  const authorizationUrl = getGoogleClient().generateAuthUrl({
    access_type: 'online',
    prompt: 'select_account',
    scope: ['openid', 'email', 'profile'],
    state,
  });
  return res.redirect(authorizationUrl);
};

export const googleCallback = async (req, res) => {
  const { code, state } = req.query;
  const stateExpiresAt = state ? googleStates.get(state) : null;
  googleStates.delete(state);
  if (!code || !stateExpiresAt || stateExpiresAt < Date.now()) return redirectGoogleError(res, 'invalid_request');

  try {
    const googleConfig = getGoogleConfig();
    const { tokens } = await getGoogleClient().getToken({ code, redirect_uri: googleConfig.redirectUri });
    if (!tokens.id_token) return redirectGoogleError(res, 'provider_error');
    const ticket = await getGoogleClient().verifyIdToken({ idToken: tokens.id_token, audience: googleConfig.clientId });
    const payload = ticket.getPayload();
    const email = payload?.email?.trim().toLowerCase();
    if (!email || payload.email_verified !== true) return redirectGoogleError(res, 'unverified_email');

    const allowedDomain = process.env.GOOGLE_ALLOWED_DOMAIN?.trim().toLowerCase();
    if (allowedDomain && !email.endsWith(`@${allowedDomain}`)) return redirectGoogleError(res, 'domain_not_allowed');

    const user = await User.findOne({ email });
    if (!user || !user.isActive || (user.status && user.status !== USER_STATUSES.ACTIVE)) return redirectGoogleError(res, 'account_not_active');

    const exchangeCode = crypto.randomBytes(32).toString('hex');
    googleExchangeCodes.set(exchangeCode, { userId: user._id.toString(), expiresAt: Date.now() + 60 * 1000 });
    return res.redirect(`${getClientUrl()}/login?google_code=${encodeURIComponent(exchangeCode)}`);
  } catch (error) {
    console.error('[Auth] Google OAuth callback failed:', error.message);
    return redirectGoogleError(res, 'provider_error');
  }
};

export const exchangeGoogleCode = async (req, res) => {
  const exchangeCode = req.body.code;
  const storedCode = exchangeCode ? googleExchangeCodes.get(exchangeCode) : null;
  googleExchangeCodes.delete(exchangeCode);
  if (!storedCode || storedCode.expiresAt < Date.now()) return res.status(401).json({ success: false, message: 'Google sign-in expired. Please try again.' });

  const user = await User.findById(storedCode.userId);
  if (!user || !user.isActive || (user.status && user.status !== USER_STATUSES.ACTIVE)) return res.status(403).json({ success: false, message: 'Your account is not active.' });
  user.lastLogin = new Date();
  await user.save({ validateBeforeSave: false });
  return sendTokenResponse(user, 200, res);
};

export const register = async (req, res) => {
  try {
    const securitySettings = await getSystemSetting('security');
    const name = req.body.name?.trim();
    const email = req.body.email?.trim().toLowerCase();
    const password = req.body.password;
    const department = req.body.department?.trim();
    if (!name || !email || !password || !department || password.length < securitySettings.passwordMinLength) return res.status(400).json({ success: false, message: `Name, university email, department, and a password of at least ${securitySettings.passwordMinLength} characters are required.` });
    if (await User.exists({ email })) return res.status(409).json({ success: false, message: 'An account with that email already exists.' });
    const user = await User.create({ name, email, password: await bcryptjs.hash(password, 12), role: ROLES.REQUESTER, requestedRole: ROLES.REQUESTER, department, status: USER_STATUSES.PENDING, isActive: false });
    return res.status(201).json({ success: true, message: 'Registration submitted. An administrator must activate your account before you can sign in.', data: { id: user._id, email: user.email } });
  } catch (error) {
    return res.status(400).json({ success: false, message: error.message });
  }
};

export const requestPasswordReset = async (req, res) => {
  try {
    const email = req.body.email?.trim().toLowerCase();
    if (!email) return res.status(400).json({ success: false, message: 'Enter your university email address.' });
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return res.status(400).json({ success: false, message: 'Enter a valid university email address.' });

    const user = await User.findOne({ email }).select('+passwordResetTokenHash +passwordResetExpires');
    if (user && user.isActive) {
      const rawToken = crypto.randomBytes(32).toString('hex');
      user.passwordResetTokenHash = crypto.createHash('sha256').update(rawToken).digest('hex');
      user.passwordResetExpires = new Date(Date.now() + 15 * 60 * 1000);
      await user.save({ validateBeforeSave: false });
      try {
        await sendResetEmail(user, rawToken, req.language);
      } catch (emailError) {
        const allowDevelopmentResetLink = process.env.ALLOW_DEVELOPMENT_RESET_LINK === 'true';
        if (process.env.NODE_ENV === 'production' && !allowDevelopmentResetLink) throw emailError;

        console.warn('[BDU Smart Store] SMTP is not configured. Returning a development-only reset link.');
        return res.status(200).json({
          success: true,
          message: 'Development reset link created. Configure SMTP before using password recovery in production.',
          resetUrl: `${process.env.CLIENT_URL || 'http://localhost:5173'}/reset-password?token=${rawToken}`,
        });
      }
    }

    return res.status(200).json({ success: true, message: resetResponse });
  } catch (error) {
    return res.status(503).json({ success: false, message: 'Password reset email service is unavailable. Please contact the administrator.' });
  }
};

export const resetPassword = async (req, res) => {
  try {
    const rawToken = req.body.token;
    const password = req.body.password;
    if (!rawToken || !password || password.length < 8) return res.status(400).json({ success: false, message: 'A valid reset token and password of at least 8 characters are required.' });

    const tokenHash = crypto.createHash('sha256').update(rawToken).digest('hex');
    const user = await User.findOne({ passwordResetTokenHash: tokenHash, passwordResetExpires: { $gt: new Date() } }).select('+passwordResetTokenHash +passwordResetExpires +password');
    if (!user) return res.status(400).json({ success: false, message: 'This reset link is invalid or has expired. Request a new one.' });

    user.password = await bcryptjs.hash(password, 12);
    user.passwordChangedAt = new Date();
    user.sessionVersion = (user.sessionVersion || 0) + 1;
    user.passwordResetTokenHash = undefined;
    user.passwordResetExpires = undefined;
    await user.save();
    return res.json({ success: true, message: 'Your password has been reset. You can now sign in.' });
  } catch (error) {
    return res.status(500).json({ success: false, message: 'The password could not be reset. Please try again.' });
  }
};

/**
 * @desc    Log out current user / Clear auth cookie
 * @route   POST /api/auth/logout
 * @access  Private
 */
export const logout = async (req, res) => {
  if (req.user?._id) {
    await User.findByIdAndUpdate(req.user._id, { $inc: { sessionVersion: 1 } });
  }

  res.clearCookie(AUTH_COOKIE, { path: '/', sameSite: 'lax', httpOnly: true, secure: process.env.NODE_ENV === 'production' });

  res.status(200).json({
    success: true,
    message: 'User logged out successfully.',
  });
};

/**
 * @desc    Get current logged in user details
 * @route   GET /api/auth/me
 * @access  Private
 */
export const getMe = async (req, res) => {
  try {
    const user = await User.findById(req.user._id).select('-password');
    res.status(200).json({
      success: true,
      data: user,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const updateMe = async (req, res) => {
  try {
    const name = req.body.name?.trim();
    const email = req.body.email?.trim().toLowerCase();
    const phone = req.body.phone?.trim() || '';
    const profilePhoto = typeof req.body.profilePhoto === 'string' ? req.body.profilePhoto : '';
    if (!name || name.length < 2 || !email) return res.status(400).json({ success: false, message: 'A valid name and email are required.' });
    if (phone.length > 40) return res.status(400).json({ success: false, message: 'Phone number must be 40 characters or fewer.' });
    if (profilePhoto && (!profilePhoto.startsWith('data:image/') || profilePhoto.length > 2800000)) return res.status(400).json({ success: false, message: 'Profile photo must be a valid image smaller than 2 MB.' });
    const duplicate = await User.exists({ email, _id: { $ne: req.user._id } });
    if (duplicate) return res.status(409).json({ success: false, message: 'That email address is already in use.' });
    const user = await User.findByIdAndUpdate(req.user._id, { $set: { name, email, phone, profilePhoto } }, { returnDocument: 'after', runValidators: true }).select('-password');
    res.json({ success: true, data: user });
  } catch (error) {
    if (error.code === 11000) return res.status(409).json({ success: false, message: 'That email address is already in use.' });
    res.status(500).json({ success: false, message: 'Profile information could not be updated.' });
  }
};

export const changePassword = async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body;
    if (!currentPassword || !newPassword || newPassword.length < 8) return res.status(400).json({ success: false, message: 'Current password and a new password of at least 8 characters are required.' });
    const user = await User.findById(req.user._id).select('+password');
    if (!user || !(await user.matchPassword(currentPassword))) return res.status(401).json({ success: false, message: 'Current password is incorrect.' });
    user.password = await bcryptjs.hash(newPassword, 12);
    user.passwordChangedAt = new Date();
    user.sessionVersion = (user.sessionVersion || 0) + 1;
    await user.save();
    res.json({ success: true, message: 'Password changed successfully.' });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Password could not be changed.' });
  }
};
