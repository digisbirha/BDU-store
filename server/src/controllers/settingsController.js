import SystemSetting from '../models/SystemSetting.js';
import AuditLog from '../models/AuditLog.js';
import { ROLES } from '../config/roles.js';
import { SYSTEM_SETTING_DEFAULTS, sanitizeSystemSetting } from '../config/systemSettings.js';
import nodemailer from 'nodemailer';

const canManage = (user, section) => user.role === ROLES.ADMIN || (user.role === ROLES.PROPERTY_ADMIN && ['inventory', 'notifications', 'store', 'workflow'].includes(section));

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
    const transport = nodemailer.createTransport({ host: email.host, port: Number(email.port || 587), secure: email.encryption === 'SSL/TLS', auth: { user: email.username, pass: email.password || process.env.SMTP_PASSWORD } });
    await transport.sendMail({ from: email.fromEmail || email.username, to: recipient, replyTo: email.replyTo || undefined, subject: 'BDU Smart Store SMTP test', text: 'This is a test email from BDU Smart Store.' });
    res.json({ success: true, message: `Test email sent to ${recipient}.` });
  } catch (error) { next(error); }
};

export default { getSettings, updateSettings };
