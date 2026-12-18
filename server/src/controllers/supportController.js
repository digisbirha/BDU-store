import SupportRequest from '../models/SupportRequest.js';
import SupportTicket from '../models/SupportTicket.js';
import AuditLog from '../models/AuditLog.js';
import bcryptjs from 'bcryptjs';
import User from '../models/User.js';
import Notification from '../models/Notification.js';
import SystemSetting from '../models/SystemSetting.js';
import nodemailer from 'nodemailer';
import { ROLE_PERMISSIONS, ROLES } from '../config/roles.js';
import { normalizeDepartment } from '../../../shared/departments.js';
import { getEthiopianPhoneVariants, normalizeEthiopianPhone, validateEthiopianPhone } from '../../../shared/ethiopianPhone.js';

const getTelegramChatId = () => process.env.TELEGRAM_CHAT_ID?.trim()
  || process.env.TELEGRAM_DEFAULT_CHAT_ID?.trim()
  || '';
const isTelegramConfigured = () => Boolean(process.env.TELEGRAM_BOT_TOKEN?.trim() && getTelegramChatId());

const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const requestedRoleMap = {
  Requester: ROLES.REQUESTER,
  Storekeeper: ROLES.STOREKEEPER,
  Head: ROLES.HEAD,
  'Property Admin': ROLES.PROPERTY_ADMIN,
  Clerk: ROLES.CLERK,
  Admin: ROLES.ADMIN,
};

const normalizeRequestedRole = (value) => {
  const normalizedValue = value?.trim().toLowerCase();
  return Object.entries(requestedRoleMap).find(([label, role]) => label.toLowerCase() === normalizedValue || role === normalizedValue)?.[1] || null;
};

const sendTeamContactEmail = async (supportRequest) => {
  const configuredEmail = (await SystemSetting.findOne({ key: 'email' }).lean())?.value || {};
  const host = configuredEmail.host || process.env.SMTP_HOST;
  const username = configuredEmail.username || process.env.SMTP_USER;
  const password = configuredEmail.password || process.env.SMTP_PASS || process.env.SMTP_PASSWORD;
  const recipient = process.env.SUPPORT_EMAIL || 'it.support@bdu.edu.et';
  if (!configuredEmail.enabled && !process.env.SMTP_HOST) return { status: 'not_configured', recipient, detail: 'Email delivery is disabled in Email Settings.' };
  if (!host || !username || !password) return { status: 'not_configured', recipient, detail: 'SMTP settings are incomplete.' };

  const port = Number(configuredEmail.port || process.env.SMTP_PORT || 587);
  const transport = nodemailer.createTransport({
    host,
    port,
    secure: configuredEmail.encryption === 'SSL/TLS' || process.env.SMTP_SECURE === 'true' || port === 465,
    auth: { user: username, pass: password },
  });

  await transport.sendMail({
    from: configuredEmail.fromEmail || process.env.SMTP_FROM || username,
    to: recipient,
    replyTo: configuredEmail.replyTo || supportRequest.email,
    subject: `[BDU Smart Store] ${supportRequest.subject}`,
    text: `Name: ${supportRequest.name}\nEmail: ${supportRequest.email}\n\n${supportRequest.message}\n\nSupport reference: ${supportRequest._id}`,
  });

  return { status: 'sent', recipient, detail: 'Email delivered.' , deliveredAt: new Date() };
};

const getSupportNotificationText = (supportRequest) => [
  `BDU Smart Store: ${supportRequest.subject}`,
  `From: ${supportRequest.name}${supportRequest.department ? ` (${supportRequest.department})` : ''}`,
  `Priority: ${supportRequest.priority}`,
  `Reference: ${supportRequest._id}`,
].join('\n');

const sendTeamContactSms = async (supportRequest) => {
  const recipient = process.env.SUPPORT_PHONE || '+251583209653';
  const accountSid = process.env.SMS_ACCOUNT_SID;
  const authToken = process.env.SMS_AUTH_TOKEN;
  const from = process.env.SMS_FROM;
  if ((process.env.SMS_PROVIDER || '').toLowerCase() !== 'twilio' || !accountSid || !authToken || !from) {
    return { status: 'not_configured', recipient, detail: 'Configure Twilio SMS settings to enable text notifications.' };
  }
  const body = new URLSearchParams({
    To: recipient,
    From: from,
    Body: `BDU Smart Store: ${supportRequest.subject}. From ${supportRequest.name}. Ref ${supportRequest._id}`.slice(0, 1500),
  });
  const response = await fetch(`https://api.twilio.com/2010-04-01/Accounts/${accountSid}/Messages.json`, {
    method: 'POST',
    headers: {
      Authorization: `Basic ${Buffer.from(`${accountSid}:${authToken}`).toString('base64')}`,
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body,
    signal: AbortSignal.timeout(10000),
  });
  if (!response.ok) return { status: 'failed', recipient, detail: 'Twilio rejected the SMS. Check provider configuration and destination.' };
  return { status: 'sent', recipient, detail: 'SMS delivered to the provider.', deliveredAt: new Date() };
};

const sendTeamTelegram = async (supportRequest) => {
  const token = process.env.TELEGRAM_BOT_TOKEN?.trim();
  const chatId = getTelegramChatId();
  if (!token || !chatId) return { status: 'not_configured', detail: 'Configure the Telegram bot token and destination chat to enable notifications.' };
  const response = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ chat_id: chatId, text: getSupportNotificationText(supportRequest), disable_web_page_preview: true }),
    signal: AbortSignal.timeout(10000),
  });
  const result = await response.json().catch(() => null);
  if (!response.ok || result?.ok !== true) return { status: 'failed', detail: 'Telegram rejected the message. Check bot permissions and destination chat.' };
  return { status: 'sent', detail: 'Telegram notification delivered.', deliveredAt: new Date() };
};

const deliverSafely = async (channel, deliver) => {
  try {
    return await deliver();
  } catch (error) {
    console.error(`Support ${channel} notification failed:`, error.message);
    return { status: 'failed', detail: `${channel} notification failed. Check server configuration and connectivity.` };
  }
};

export const getSupportRequests = async (req, res, next) => {
  try {
    const requests = await SupportRequest.find().sort({ createdAt: -1 }).limit(100).lean();
    return res.json({ success: true, data: requests });
  } catch (error) {
    return next(error);
  }
};

export const updateSupportRequestStatus = async (req, res, next) => {
  try {
    const { status } = req.body;
    if (!['Open', 'In Progress', 'Resolved'].includes(status)) {
      return res.status(400).json({ success: false, message: 'Status must be Open, In Progress, or Resolved.' });
    }
    const currentRequest = await SupportRequest.findById(req.params.requestId);
    if (!currentRequest) return res.status(404).json({ success: false, message: 'Support request not found.' });
    const validTransition = currentRequest.status === status || (currentRequest.status === 'Open' && status === 'In Progress') || (currentRequest.status === 'In Progress' && status === 'Resolved') || (currentRequest.status === 'Resolved' && status === 'Open');
    if (!validTransition) return res.status(409).json({ success: false, message: `Cannot move an account request from ${currentRequest.status} to ${status}.` });
    const request = await SupportRequest.findByIdAndUpdate(req.params.requestId, { status }, { returnDocument: 'after', runValidators: true });
    await AuditLog.create({ actor: req.user._id, actorRole: req.user.role, actorDepartment: req.user.department, action: 'support.status_updated', entity: 'SupportRequest', entityId: request._id, newValue: { status } });
    return res.json({ success: true, data: request });
  } catch (error) {
    return next(error);
  }
};

export const createSupportRequest = async (req, res) => {
  try {
    const { name, email, department, employeeId, supervisorName, usernamePreference, sex, phone, requestedRole, subject, message, source = 'Contact', priority = 'Normal' } = req.body;
    const phoneError = validateEthiopianPhone(phone, { required: source === 'Login' });
    if (phoneError) return res.status(400).json({ success: false, message: phoneError });

    if (!name?.trim() || !email?.trim() || !message?.trim()) {
      return res.status(400).json({ success: false, message: 'Name, email, and message are required.' });
    }

    if (source === 'Login' && (!department?.trim() || !employeeId?.trim() || !usernamePreference?.trim() || !sex || !phone?.trim() || !requestedRole)) {
      return res.status(400).json({ success: false, message: 'Department, employee ID, username preference, sex, phone number, and requested role are required for account activation.' });
    }

    const supportRequest = await SupportRequest.create({
      name,
      email,
      department,
      employeeId,
      supervisorName,
      usernamePreference,
      sex,
      phone: normalizeEthiopianPhone(phone),
      requestedRole,
      subject: subject?.trim() || (source === 'Login' ? 'Account activation request' : 'General support request'),
      message,
      source: ['Login', 'Contact'].includes(source) ? source : 'Contact',
      priority: priority === 'Urgent' ? 'Urgent' : 'Normal',
    });

    const [emailDelivery, smsDelivery, telegramDelivery] = await Promise.all([
      deliverSafely('email', () => sendTeamContactEmail(supportRequest)),
      deliverSafely('SMS', () => sendTeamContactSms(supportRequest)),
      deliverSafely('Telegram', () => sendTeamTelegram(supportRequest)),
    ]);
    const delivery = { email: emailDelivery, sms: smsDelivery, telegram: telegramDelivery, checkedAt: new Date() };
    supportRequest.delivery = delivery;
    await supportRequest.save().catch((saveError) => console.error('Support delivery status could not be saved:', saveError.message));

    const administrators = await User.find({ role: ROLES.ADMIN, isActive: true }).select('_id').lean();
    if (administrators.length) {
      await Notification.insertMany(administrators.map(({ _id }) => ({
        recipient: _id,
        type: 'Support Request',
        title: 'New support request',
        message: `${name.trim()} sent a message: ${supportRequest.subject}`,
      })));
    }

    const sentChannels = Object.entries(delivery).filter(([channel, result]) => channel !== 'checkedAt' && result.status === 'sent').map(([channel]) => channel);
    const failedChannels = Object.entries(delivery).filter(([channel, result]) => channel !== 'checkedAt' && result.status === 'failed').map(([channel]) => channel);
    const deliveryMessage = sentChannels.length
      ? `Your request was saved. Real-time notification sent by ${sentChannels.join(', ')}; other channels will show their setup status below.`
      : failedChannels.length
        ? `Your request was saved for Admin follow-up, but notification delivery failed for ${failedChannels.join(', ')}. The delivery status is shown below.`
        : 'Your request was saved for Admin follow-up. No external notification channel is currently configured.';
    return res.status(201).json({
      success: true,
      message: deliveryMessage,
      data: { id: supportRequest._id, status: supportRequest.status, emailDelivered: emailDelivery.status === 'sent', delivery },
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: 'The support request could not be saved.' });
  }
};

export const getPublicSupportNotificationConfig = async (req, res, next) => {
  try {
    const emailSetting = (await SystemSetting.findOne({ key: 'email' }).lean())?.value || {};
    const smsConfigured = (process.env.SMS_PROVIDER || '').toLowerCase() === 'twilio' && Boolean(process.env.SMS_ACCOUNT_SID && process.env.SMS_AUTH_TOKEN && process.env.SMS_FROM);
    const telegramConfigured = isTelegramConfigured();
    return res.json({
      success: true,
      data: {
        email: Boolean(emailSetting.enabled && emailSetting.host && emailSetting.username),
        sms: smsConfigured,
        telegram: telegramConfigured,
      },
    });
  } catch (error) {
    return next(error);
  }
};

export const getAdminSupportNotificationConfig = async (req, res, next) => {
  try {
    const emailSetting = (await SystemSetting.findOne({ key: 'email' }).lean())?.value || {};
    return res.json({
      success: true,
      data: {
        email: {
          enabled: Boolean(emailSetting.enabled),
          host: emailSetting.host || '',
          port: Number(emailSetting.port || 587),
          username: emailSetting.username || '',
          fromEmail: emailSetting.fromEmail || '',
          replyTo: emailSetting.replyTo || '',
          configured: Boolean(emailSetting.host && emailSetting.username),
        },
        sms: {
          enabled: (process.env.SMS_PROVIDER || '').toLowerCase() === 'twilio',
          configured: Boolean(process.env.SMS_ACCOUNT_SID && process.env.SMS_AUTH_TOKEN && process.env.SMS_FROM),
        },
        telegram: {
          enabled: isTelegramConfigured(),
          configured: isTelegramConfigured(),
        },
      },
    });
  } catch (error) {
    return next(error);
  }
};

export const updateSupportNotificationConfig = async (req, res, next) => {
  try {
    const email = req.body?.email || {};
    const previous = await SystemSetting.findOne({ key: 'email' }).lean();
    const nextEmail = { ...(previous?.value || {}), ...email };
    const setting = await SystemSetting.findOneAndUpdate(
      { key: 'email' },
      { $set: { value: nextEmail, updatedBy: req.user._id } },
      { upsert: true, returnDocument: 'after', runValidators: true }
    ).lean();
    return res.json({ success: true, data: setting.value });
  } catch (error) {
    return next(error);
  }
};

export const testSupportNotificationChannel = async (req, res, next) => {
  try {
    const channel = String(req.body?.channel || '').toLowerCase();
    const supportRequest = {
      _id: 'SUPPORT-TEST',
      name: req.user?.name || 'BDU Support Test',
      email: req.user?.email || '',
      department: req.user?.department || '',
      subject: 'Support notification test',
    };

    let result;
    if (channel === 'email') result = await deliverSafely('email', () => sendTeamContactEmail(supportRequest));
    else if (channel === 'sms') result = await deliverSafely('SMS', () => sendTeamContactSms(supportRequest));
    else if (channel === 'telegram') result = await deliverSafely('Telegram', () => sendTeamTelegram(supportRequest));
    else return res.status(400).json({ success: false, message: 'Channel must be email, sms, or telegram.' });

    const success = result.status === 'sent';
    return res.status(success ? 200 : 400).json({ success, message: success ? 'Test notification sent.' : result.detail, data: result });
  } catch (error) {
    return next(error);
  }
};

export const createSupportTicket = async (req, res, next) => {
  try {
    const { name, email, phone = '', subject, message, priority = 'Normal' } = req.body;
    const phoneError = validateEthiopianPhone(phone);
    if (phoneError) return res.status(400).json({ success: false, message: phoneError });
    if (!name?.trim() || !email?.trim() || !subject?.trim() || !message?.trim()) {
      return res.status(400).json({ success: false, message: 'Name, email, subject, and message are required.' });
    }

    const normalizedPhone = normalizeEthiopianPhone(phone);
    const referenceId = `SUP-${Date.now().toString(36).toUpperCase()}-${Math.random().toString(36).slice(2, 7).toUpperCase()}`;
    const ticket = await SupportTicket.create({
      referenceId,
      name: name.trim(),
      email: email.trim().toLowerCase(),
      phone: normalizedPhone,
      subject: subject.trim(),
      message: message.trim(),
      priority: priority === 'Urgent' ? 'Urgent' : 'Normal',
      source: 'Contact',
    });

    const [emailDelivery, smsDelivery, telegramDelivery] = await Promise.all([
      deliverSafely('email', () => sendTeamContactEmail(ticket)),
      deliverSafely('SMS', () => sendTeamContactSms(ticket)),
      deliverSafely('Telegram', () => sendTeamTelegram(ticket)),
    ]);
    ticket.delivery = { email: emailDelivery, sms: smsDelivery, telegram: telegramDelivery, checkedAt: new Date() };
    await ticket.save();

    return res.status(201).json({
      success: true,
      message: 'Your support ticket was saved.',
      data: { referenceId: ticket.referenceId, status: ticket.status, delivery: ticket.delivery },
    });
  } catch (error) {
    if (error.code === 11000) return res.status(409).json({ success: false, message: 'A support ticket with this reference already exists.' });
    return next(error);
  }
};

export const updateSupportTicketStatus = async (req, res, next) => {
  try {
    const statusMap = { open: 'open', in_progress: 'in_progress', resolved: 'resolved' };
    const status = statusMap[String(req.body.status || '').toLowerCase().replace(/[- ]/g, '_')];
    if (!status) return res.status(400).json({ success: false, message: 'Status must be open, in_progress, or resolved.' });

    const ticket = await SupportTicket.findByIdAndUpdate(req.params.ticketId, { status }, { returnDocument: 'after', runValidators: true });
    if (!ticket) return res.status(404).json({ success: false, message: 'Support ticket not found.' });

    await AuditLog.create({ actor: req.user._id, actorRole: req.user.role, actorDepartment: req.user.department, action: 'support.ticket_status_updated', entity: 'SupportTicket', entityId: ticket._id, newValue: { status } });
    return res.json({ success: true, data: ticket });
  } catch (error) {
    return next(error);
  }
};

export const activateAccountFromRequest = async (req, res, next) => {
  try {
    const request = await SupportRequest.findById(req.params.requestId);
    if (!request) return res.status(404).json({ success: false, message: 'Account request not found.' });
    if (request.source !== 'Login') return res.status(400).json({ success: false, message: 'Only login account requests can be activated.' });
    if (request.status === 'Resolved') return res.status(409).json({ success: false, message: 'This account request has already been resolved.' });

    const role = normalizeRequestedRole(request.requestedRole);
    const password = req.body.password;
    const employeeId = (typeof req.body.employeeId === 'string' ? req.body.employeeId.trim() : '') || request.employeeId?.trim();
    const submittedDepartment = (typeof req.body.department === 'string' ? req.body.department.trim() : '') || request.department?.trim();
    const submittedPhone = typeof req.body.phone === 'string' ? req.body.phone.trim() : request.phone?.trim() || '';
    const phone = normalizeEthiopianPhone(submittedPhone);
    const department = normalizeDepartment(submittedDepartment);
    if (!role) return res.status(400).json({ success: false, message: 'This account request has an invalid role. Ask the employee to submit it again.' });
    if (!password || password.length < 8 || !employeeId || !submittedDepartment) return res.status(400).json({ success: false, message: 'A password of at least 8 characters, employee ID, and department are required to activate this account.' });
    const phoneError = validateEthiopianPhone(phone, { required: true });
    if (phoneError) return res.status(400).json({ success: false, message: phoneError });
    if (!department) return res.status(400).json({ success: false, message: `Select a valid department. '${submittedDepartment}' is not in the department list.` });
    const normalizedEmail = request.email.trim().toLowerCase();
    if (await User.exists({ email: normalizedEmail })) return res.status(409).json({ success: false, message: 'An account with this email already exists.' });
    if (await User.exists({ employeeId: new RegExp(`^${escapeRegex(employeeId)}$`, 'i') })) return res.status(409).json({ success: false, message: 'An account with this employee ID already exists.' });
    if (await User.exists({ phone: { $in: getEthiopianPhoneVariants(phone) } })) return res.status(409).json({ success: false, message: 'An account with this phone number already exists.' });
    if (role === ROLES.HEAD && await User.exists({ role: ROLES.HEAD, department, isActive: true })) return res.status(409).json({ success: false, message: 'An active Head is already assigned to this department.' });

    const user = await User.create({ name: request.name, email: normalizedEmail, phone, password: await bcryptjs.hash(password, 12), role, requestedRole: role, department, employeeId, permissions: ROLE_PERMISSIONS[role] || [], status: 'active', isActive: true, approvedBy: req.user._id, approvedAt: new Date() });
    request.status = 'Resolved';
    await request.save();
    await AuditLog.create({ actor: req.user._id, actorRole: req.user.role, actorDepartment: req.user.department, action: 'support.account_activated', entity: 'SupportRequest', entityId: request._id, newValue: { status: request.status, userId: user._id, role: user.role, department: user.department } });
    return res.status(201).json({ success: true, message: 'Account activated successfully. The employee can now sign in with their email and password.', data: { userId: user._id, name: user.name, email: user.email, role: user.role, department: user.department, status: user.status } });
  } catch (error) {
    if (error.code === 11000) return res.status(409).json({ success: false, message: 'An account with one of these identity details already exists.' });
    return next(error);
  }
};