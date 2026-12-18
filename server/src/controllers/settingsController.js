import SystemSetting from '../models/SystemSetting.js';
import AuditLog from '../models/AuditLog.js';
import { ROLES } from '../config/roles.js';
import { SYSTEM_SETTING_DEFAULTS, sanitizeSystemSetting } from '../config/systemSettings.js';
import { normalizeEthiopianPhone, validateEthiopianPhone } from '../../../shared/ethiopianPhone.js';
import nodemailer from 'nodemailer';
import os from 'node:os';
import mongoose from 'mongoose';

const canManage = (user, section) => user.role === ROLES.ADMIN || (user.role === ROLES.PROPERTY_ADMIN && ['inventory', 'notifications', 'store', 'workflow'].includes(section));

export const getSystemInfo = async (_req, res, next) => {
  try {
    let databaseStatistics = null;
    let statisticsUnavailableReason = '';
    if (mongoose.connection.readyState === 1 && mongoose.connection.db) {
      try {
        databaseStatistics = await mongoose.connection.db.stats();
      } catch {
        statisticsUnavailableReason = 'Database statistics are unavailable for this database user.';
      }
    } else {
      statisticsUnavailableReason = 'Database statistics are unavailable while the database is disconnected.';
    }

    res.json({
      success: true,
      data: {
        generatedAt: new Date().toISOString(),
        service: 'bdu-smart-store-api',
        status: mongoose.connection.readyState === 1 ? 'ok' : 'degraded',
        runtime: {
          nodeVersion: process.version,
          environment: process.env.NODE_ENV || 'development',
          operatingSystem: `${os.type()} ${os.release()}`,
          architecture: process.arch,
          uptimeSeconds: Math.floor(process.uptime()),
          memory: process.memoryUsage(),
        },
        database: {
          status: mongoose.connection.readyState === 1 ? 'connected' : 'disconnected',
          name: mongoose.connection.name || 'Unknown',
          statisticsAvailable: Boolean(databaseStatistics),
          statisticsUnavailableReason,
          collections: databaseStatistics?.collections ?? null,
          dataSizeBytes: databaseStatistics?.dataSize ?? null,
          storageSizeBytes: databaseStatistics?.storageSize ?? null,
        },
      },
    });
  } catch (error) { next(error); }
};

export const getSettings = async (req, res, next) => {
  try {
    const section = req.query.section;
    if (!SYSTEM_SETTING_DEFAULTS[section] || !canManage(req.user, section)) return res.status(403).json({ success: false, message: 'You are not authorized to view these settings.' });
    const setting = await SystemSetting.findOne({ key: section }).lean();
    res.json({ success: true, data: sanitizeSystemSetting(section, setting?.value) });
  } catch (error) { next(error); }
};

export const updateSettings = async (req, res, next) => {
  try {
    const section = req.params.section;
    if (!SYSTEM_SETTING_DEFAULTS[section] || !canManage(req.user, section)) return res.status(403).json({ success: false, message: 'You are not authorized to update these settings.' });
    const nextValue = sanitizeSystemSetting(section, req.body);
    if (section === 'notifications') {
      const phoneError = validateEthiopianPhone(req.body.phone);
      if (phoneError) return res.status(400).json({ success: false, message: phoneError });
      nextValue.phone = normalizeEthiopianPhone(req.body.phone);
    }
    const previous = await SystemSetting.findOne({ key: section }).lean();
    const setting = await SystemSetting.findOneAndUpdate({ key: section }, { $set: { value: nextValue, updatedBy: req.user._id } }, { upsert: true, returnDocument: 'after', runValidators: true }).lean();
    await AuditLog.create({ actor: req.user._id, actorRole: req.user.role, actorDepartment: req.user.department, action: `settings.${section}.updated`, entity: 'SystemSetting', entityId: setting._id, previousValue: sanitizeSystemSetting(section, previous?.value), newValue: nextValue, description: `${section} settings updated` });
    res.json({ success: true, data: sanitizeSystemSetting(section, setting.value) });
  } catch (error) { next(error); }
};

export const sendTestEmail = async (req, res, next) => {
  try {
    const recipient = req.body.to?.trim();
    if (!recipient) return res.status(400).json({ success: false, message: 'A test recipient email is required.' });
    const setting = await SystemSetting.findOne({ key: 'email' }).lean();
    const email = sanitizeSystemSetting('email', setting?.value);
    if (!email.enabled || !email.host || !email.username) return res.status(400).json({ success: false, message: 'Save enabled SMTP settings before sending a test email.' });
    const port = Number(email.port || process.env.SMTP_PORT || 587);
    const transport = nodemailer.createTransport({ host: email.host, port, secure: email.encryption === 'SSL/TLS' || process.env.SMTP_SECURE === 'true' || port === 465, auth: { user: email.username, pass: email.password || process.env.SMTP_PASS || process.env.SMTP_PASSWORD } });
    await transport.sendMail({ from: email.fromEmail || email.username, to: recipient, replyTo: email.replyTo || undefined, subject: 'BDU Smart Store SMTP test', text: 'This is a test email from BDU Smart Store.' });
    res.json({ success: true, message: `Test email sent to ${recipient}.` });
  } catch (error) { next(error); }
};

export default { getSettings, updateSettings };
