import TelegramLog from '../models/TelegramLog.js';
import { sendTelegramMessage } from '../services/telegramBot.js';

const CHAT_ID_PATTERN = /^-?\d{1,20}$/;

const getMessageId = (telegramResponse) => {
  const value = telegramResponse?.result?.message_id;
  return value === undefined || value === null ? '' : String(value);
};

const getProviderError = (telegramResponse) => {
  const description = telegramResponse?.description;
  return typeof description === 'string' && description.trim()
    ? description
    : 'Telegram did not acknowledge the message as successful.';
};

export const sendTelegram = async (req, res, next) => {
  const defaultChatId = process.env.TELEGRAM_DEFAULT_CHAT_ID?.trim()
    || process.env.TELEGRAM_CHAT_ID?.trim()
    || '';
  if (!CHAT_ID_PATTERN.test(defaultChatId)) {
    return res.status(503).json({ ok: false, description: 'Set a valid TELEGRAM_DEFAULT_CHAT_ID on the server before sending messages.' });
  }

  const requestedChatId = req.body?.chatId ?? req.body?.chat_id;
  const chatId = typeof requestedChatId === 'string' && requestedChatId.trim()
    ? requestedChatId.trim()
    : defaultChatId;
  const message = typeof req.body?.message === 'string' ? req.body.message.trim() : '';

  if (!CHAT_ID_PATTERN.test(chatId)) {
    return res.status(400).json({ ok: false, description: 'Enter a valid numeric Telegram chat ID.' });
  }
  if (chatId !== defaultChatId) {
    return res.status(403).json({ ok: false, description: 'Telegram tests can only be sent to the server-configured default chat ID.' });
  }
  if (!message || message.length > 4096) {
    return res.status(400).json({ ok: false, description: 'Message must contain 1 to 4096 characters.' });
  }

  const log = { chatId, message };
  try {
    let delivery;
    try {
      delivery = await sendTelegramMessage({ chatId, message });
    } catch (error) {
      await TelegramLog.create({
        ...log,
        status: 'failed',
        error: String(error.message || 'Telegram message delivery failed.').slice(0, 1000),
      });
      return res.status(error.statusCode || 502).json({
        ok: false,
        description: error.message || 'Telegram message delivery failed.',
      });
    }

    const sent = delivery.accepted && delivery.telegramResponse?.ok === true;
    await TelegramLog.create({
      ...log,
      status: sent ? 'sent' : 'failed',
      messageId: getMessageId(delivery.telegramResponse),
      error: sent ? '' : getProviderError(delivery.telegramResponse),
      telegramResponse: delivery.telegramResponse,
    });

    return res.status(sent ? 200 : 502).json(delivery.telegramResponse);
  } catch (error) {
    return next(error);
  }
};

export const getTelegramLogs = async (_req, res, next) => {
  try {
    const logs = await TelegramLog.find()
      .sort({ createdAt: -1 })
      .limit(20)
      .lean();
    return res.json({ logs });
  } catch (error) {
    return next(error);
  }
};
