import mongoose from 'mongoose';

const newsletterSubscriberSchema = new mongoose.Schema(
  {
    email: { type: String, required: true, trim: true, lowercase: true, maxlength: 160, unique: true },
  },
  { timestamps: true },
);

export default mongoose.model('NewsletterSubscriber', newsletterSubscriberSchema);