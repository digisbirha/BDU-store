import EmailLog from '../models/EmailLog.js';
import { sendGmailEmail } from '../services/emailAlertService.js';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const isValidEmail = (value) => typeof value === 'string' && value.length <= 254 && EMAIL_PATTERN.test(value);

const getSendErrorResponse = (error) => ({
  success: false,
  error: typeof error.message === 'string' && error.message.trim() ? error.message : 'Email delivery failed.',
  ...(error.code ? { code: error.code } : {}),
  ...(error.responseCode ? { responseCode: error.responseCode } : {}),
  ...(error.response ? { smtpResponse: error.response } : {}),
});

export const sendEmail = async (req, res, next) => {
  const defaultEmail = process.env.DEFAULT_EMAIL?.trim() || '';
  if (!isValidEmail(defaultEmail)) {
    return res.status(503).json({ success: false, error: 'Set a valid DEFAULT_EMAIL on the server before sending email.' });
  }

  const to = typeof req.body?.to === 'string' && req.body.to.trim() ? req.body.to.trim() : defaultEmail;
  const subject = typeof req.body?.subject === 'string' ? req.body.subject.trim() : '';
  const text = typeof req.body?.text === 'string' ? req.body.text.trim() : '';
  if (!isValidEmail(to)) return res.status(400).json({ success: false, error: 'Enter a valid recipient email address.' });
  if (to.toLowerCase() !== defaultEmail.toLowerCase()) {
    return res.status(403).json({ success: false, error: 'Email alerts can only be sent to the server-configured DEFAULT_EMAIL.' });
  }
  if (!subject || subject.length > 200 || /[\r\n]/.test(subject)) {
    return res.status(400).json({ success: false, error: 'Subject must contain 1 to 200 characters and no line breaks.' });
  }
  if (!text || text.length > 5000) {
    return res.status(400).json({ success: false, error: 'Message must contain 1 to 5000 characters.' });
  }

  const log = { to: to.toLowerCase(), subject, text };
  try {
    let delivery;
    try {
      delivery = await sendGmailEmail({ to, subject, text });
    } catch (error) {
      await EmailLog.create({
        ...log,
        status: 'failed',
        error: String(error.message || 'Email delivery failed.').slice(0, 1000),
      });
      return res.status(error.statusCode || 502).json(getSendErrorResponse(error));
    }

    await EmailLog.create({
      ...log,
      status: 'sent',
      messageId: delivery.messageId,
    });
    return res.status(200).json({
      success: true,
      messageId: delivery.messageId,
      response: delivery.response,
    });
  } catch (error) {
    return next(error);
  }
};

export const getEmailLogs = async (_req, res, next) => {
  try {
    const logs = await EmailLog.find()
      .sort({ createdAt: -1 })
      .limit(20)
      .lean();
    return res.json({ logs });
  } catch (error) {
    return next(error);
  }
};
