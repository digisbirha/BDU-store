import NewsletterSubscriber from '../models/NewsletterSubscriber.js';
import SystemSetting from '../models/SystemSetting.js';
import nodemailer from 'nodemailer';

const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

export const subscribeToNewsletter = async (req, res, next) => {
  try {
    const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';

    if (!email || email.length > 160 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return res.status(400).json({ success: false, message: 'Enter a valid email address.' });
    }

    const alreadySubscribed = () => res.status(200).json({
      success: true,
      alreadySubscribed: true,
      message: 'This email is already subscribed.',
    });
    if (await NewsletterSubscriber.exists({ email })) return alreadySubscribed();

    await NewsletterSubscriber.create({ email });
    return res.status(201).json({
      success: true,
      alreadySubscribed: false,
      message: 'Thank you for subscribing! Welcome to our community.',
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(200).json({
        success: true,
        alreadySubscribed: true,
        message: 'This email is already subscribed.',
      });
    }
    return next(error);
  }
};

export const getNewsletterSubscribers = async (req, res, next) => {
  try {
    const page = Math.max(1, Number.parseInt(req.query.page, 10) || 1);
    const limit = Math.min(100, Math.max(1, Number.parseInt(req.query.limit, 10) || 25));
    const search = typeof req.query.search === 'string' ? req.query.search.trim().slice(0, 160) : '';
    const filter = search ? { email: new RegExp(escapeRegex(search), 'i') } : {};
    const [subscribers, total, totalSubscribers] = await Promise.all([
      NewsletterSubscriber.find(filter)
        .select('email createdAt')
        .sort({ createdAt: -1, _id: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .lean(),
      NewsletterSubscriber.countDocuments(filter),
      NewsletterSubscriber.countDocuments(),
    ]);

    return res.json({
      success: true,
      data: { subscribers, page, limit, total, totalSubscribers, totalPages: Math.ceil(total / limit) },
    });
  } catch (error) {
    return next(error);
  }
};

export const deleteNewsletterSubscriber = async (req, res, next) => {
  try {
    if (!/^[a-f\d]{24}$/i.test(req.params.subscriberId)) {
      return res.status(400).json({ success: false, message: 'A valid subscriber ID is required.' });
    }
    const subscriber = await NewsletterSubscriber.findByIdAndDelete(req.params.subscriberId);
    if (!subscriber) return res.status(404).json({ success: false, message: 'Subscriber not found.' });
    return res.json({ success: true, message: 'Subscriber removed.' });
  } catch (error) {
    return next(error);
  }
};

export const sendNewsletterCampaign = async (req, res, next) => {
  try {
    const subject = typeof req.body?.subject === 'string' ? req.body.subject.trim() : '';
    const message = typeof req.body?.message === 'string' ? req.body.message.trim() : '';
    if (!subject || subject.length > 160 || /[\r\n]/.test(subject) || !message || message.length > 10000) {
      return res.status(400).json({ success: false, message: 'Enter a subject (up to 160 characters) and message (up to 10,000 characters).' });
    }

    const configuredEmail = (await SystemSetting.findOne({ key: 'email' }).lean())?.value || {};
    const host = configuredEmail.host || process.env.SMTP_HOST;
    const username = configuredEmail.username || process.env.SMTP_USER;
    const password = configuredEmail.password || process.env.SMTP_PASS || process.env.SMTP_PASSWORD;
    if ((!configuredEmail.enabled && !process.env.SMTP_HOST) || !host || !username || !password) {
      return res.status(503).json({ success: false, message: 'Newsletter email is unavailable. Configure and enable SMTP in System Settings first.' });
    }

    const subscribers = await NewsletterSubscriber.find().select('email').sort({ _id: 1 }).lean();
    if (!subscribers.length) {
      return res.status(409).json({ success: false, message: 'There are no newsletter subscribers to receive this message.' });
    }

    const port = Number(configuredEmail.port || process.env.SMTP_PORT || 587);
    const transport = nodemailer.createTransport({
      host,
      port,
      secure: configuredEmail.encryption === 'SSL/TLS' || process.env.SMTP_SECURE === 'true' || port === 465,
      auth: { user: username, pass: password },
    });
    const from = configuredEmail.fromEmail || process.env.SMTP_FROM || username;
    let sent = 0;
    let failed = 0;

    for (let index = 0; index < subscribers.length; index += 10) {
      const batch = subscribers.slice(index, index + 10);
      const results = await Promise.all(batch.map(async ({ email }) => {
        try {
          await transport.sendMail({
            from,
            to: email,
            subject,
            text: `${message}\n\nYou received this because you subscribed to BDU Smart Store updates.`,
          });
          return true;
        } catch (error) {
          console.error('[BDU Smart Store] Newsletter delivery failed:', error.message);
          return false;
        }
      }));
      sent += results.filter(Boolean).length;
      failed += results.filter((delivered) => !delivered).length;
    }

    const success = failed === 0;
    return res.status(success ? 200 : 207).json({
      success,
      message: success
        ? `Newsletter sent to ${sent} subscriber${sent === 1 ? '' : 's'}.`
        : `Newsletter delivery partially failed: ${sent} sent, ${failed} failed.`,
      data: { total: subscribers.length, sent, failed },
    });
  } catch (error) {
    return next(error);
  }
};