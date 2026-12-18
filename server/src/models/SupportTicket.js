import mongoose from 'mongoose';
import { ETHIOPIAN_PHONE_ERROR_MESSAGE, isValidEthiopianPhone } from '../../../shared/ethiopianPhone.js';

const supportTicketSchema = new mongoose.Schema({
  referenceId: { type: String, required: true, unique: true, trim: true, maxlength: 40 },
  name: { type: String, required: true, trim: true, maxlength: 120 },
  email: {
    type: String,
    required: true,
    trim: true,
    lowercase: true,
    maxlength: 160,
    match: [/^[^\s@]+@[^\s@]+\.[^\s@]+$/, 'Enter a valid email address.'],
  },
  phone: {
    type: String,
    trim: true,
    maxlength: 40,
    validate: {
      validator: (value) => !value || isValidEthiopianPhone(value),
      message: ETHIOPIAN_PHONE_ERROR_MESSAGE,
    },
  },
  subject: { type: String, required: true, trim: true, maxlength: 180 },
  message: { type: String, required: true, trim: true, maxlength: 4000 },
  priority: { type: String, enum: ['Normal', 'Urgent'], default: 'Normal' },
  source: { type: String, enum: ['Contact'], default: 'Contact' },
  status: { type: String, enum: ['open', 'in_progress', 'resolved'], default: 'open' },
  delivery: { type: mongoose.Schema.Types.Mixed, default: {} },
}, { timestamps: true });

supportTicketSchema.index({ status: 1, createdAt: -1 });

export default mongoose.model('SupportTicket', supportTicketSchema);
