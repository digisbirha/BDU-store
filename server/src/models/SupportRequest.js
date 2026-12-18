import mongoose from 'mongoose';
import { ETHIOPIAN_PHONE_ERROR_MESSAGE, isValidEthiopianPhone } from '../../../shared/ethiopianPhone.js';

const deliveryStatusSchema = new mongoose.Schema({
  status: { type: String, enum: ['sent', 'failed', 'not_configured'], required: true },
  recipient: { type: String, trim: true, maxlength: 180 },
  detail: { type: String, trim: true, maxlength: 300 },
  deliveredAt: { type: Date },
}, { _id: false });

const supportRequestSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 120 },
    email: { type: String, required: true, trim: true, lowercase: true, maxlength: 160 },
    department: { type: String, trim: true, maxlength: 160 },
    employeeId: { type: String, trim: true, maxlength: 80 },
    supervisorName: { type: String, trim: true, maxlength: 120 },
    usernamePreference: { type: String, trim: true, maxlength: 80 },
    sex: { type: String, enum: ['Female', 'Male', 'Other', 'Prefer not to say'] },
    phone: {
      type: String,
      trim: true,
      maxlength: 40,
      validate: {
        validator: (value) => !value || isValidEthiopianPhone(value),
        message: ETHIOPIAN_PHONE_ERROR_MESSAGE,
      },
    },
    requestedRole: { type: String, enum: ['Requester', 'Storekeeper', 'Head', 'Property Admin', 'Clerk', 'Admin'] },
    subject: { type: String, required: true, trim: true, maxlength: 180 },
    message: { type: String, required: true, trim: true, maxlength: 4000 },
    status: { type: String, enum: ['Open', 'In Progress', 'Resolved'], default: 'Open' },
    priority: { type: String, enum: ['Normal', 'Urgent'], default: 'Normal' },
    source: { type: String, enum: ['Login', 'Contact'], default: 'Contact' },
    delivery: {
      email: { type: deliveryStatusSchema },
      sms: { type: deliveryStatusSchema },
      telegram: { type: deliveryStatusSchema },
      checkedAt: { type: Date },
    },
  },
  { timestamps: true },
);

export default mongoose.model('SupportRequest', supportRequestSchema);