import { canonicalizeEthiopianPhone, validateEthiopianPhone } from '../../../shared/ethiopianPhone.js';
import SmsLog from '../models/SmsLog.js';
import { sendAfroMessageSms } from '../services/afroMessageSms.js';

const getMessageId = (apiData) => {
  const value = apiData?.messageId
    ?? apiData?.message_id
    ?? apiData?.data?.messageId
    ?? apiData?.data?.message_id
    ?? apiData?.data?.id;
  return value === undefined || value === null ? '' : String(value);
};

const getProviderError = (apiData) => {
  const value = [apiData?.error, apiData?.message, apiData?.detail]
    .find((candidate) => typeof candidate === 'string' && candidate.trim());
  return value || 'AfroMessage did not acknowledge the SMS as successful.';
};

export const sendSms = async (req, res, next) => {
  const defaultPhone = process.env.DEFAULT_PHONE?.trim() || '';
  const to = typeof req.body?.to === 'string' && req.body.to.trim() ? req.body.to.trim() : defaultPhone;
  const defaultPhoneError = validateEthiopianPhone(defaultPhone, { required: true });
  if (defaultPhoneError) {
    return res.status(503).json({ acknowledge: 'error', error: 'Set a valid DEFAULT_PHONE on the server before sending SMS.' });
  }
  const message = typeof req.body?.message === 'string' ? req.body.message.trim() : '';
  const phoneError = validateEthiopianPhone(to, { required: true });
  if (phoneError) return res.status(400).json({ acknowledge: 'error', error: phoneError });
  if (canonicalizeEthiopianPhone(to) !== canonicalizeEthiopianPhone(defaultPhone)) {
    return res.status(403).json({ acknowledge: 'error', error: 'SMS tests can only be sent to the server-configured DEFAULT_PHONE.' });
  }
  if (!message || message.length > 1000) {
    return res.status(400).json({ acknowledge: 'error', error: 'Message must contain 1 to 1000 characters.' });
  }

  const recipient = canonicalizeEthiopianPhone(to);
  try {
    let delivery;
    try {
      delivery = await sendAfroMessageSms({ to: recipient, message });
    } catch (error) {
      await SmsLog.create({
        to: recipient,
        message,
        status: 'failed',
        providerStatus: null,
        error: error.message,
        providerResponse: null,
      });
      return res.status(error.statusCode || 502).json({ acknowledge: 'error', error: error.message });
    }

    const sent = delivery.accepted && delivery.providerResponse?.acknowledge === 'success';
    await SmsLog.create({
      to: recipient,
      message,
      status: sent ? 'sent' : 'failed',
      messageId: getMessageId(delivery.providerResponse),
      providerStatus: delivery.providerStatus,
      error: sent ? '' : getProviderError(delivery.providerResponse),
      providerResponse: delivery.providerResponse,
    });

    return res.status(sent ? 200 : 502).json(delivery.providerResponse);
  } catch (error) {
    return next(error);
  }
};

export const getSmsLogs = async (_req, res, next) => {
  try {
    const logs = await SmsLog.find()
      .sort({ createdAt: -1 })
      .limit(20)
      .lean();
    return res.json({ logs });
  } catch (error) {
    return next(error);
  }
};
