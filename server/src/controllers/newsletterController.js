import NewsletterSubscriber from '../models/NewsletterSubscriber.js';

export const subscribeToNewsletter = async (req, res, next) => {
  try {
    const email = req.body.email?.trim().toLowerCase();

    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return res.status(400).json({ success: false, message: 'Enter a valid email address.' });
    }

    const subscriber = await NewsletterSubscriber.findOneAndUpdate(
      { email },
      { $setOnInsert: { email } },
      { upsert: true, new: true, setDefaultsOnInsert: true },
    );

    return res.status(201).json({
      success: true,
      message: subscriber.createdAt.getTime() === subscriber.updatedAt.getTime()
        ? 'You are subscribed to system updates.'
        : 'This email is already subscribed.',
    });
  } catch (error) {
    return next(error);
  }
};