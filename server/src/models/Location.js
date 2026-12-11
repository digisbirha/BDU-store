import mongoose from 'mongoose';

const locationSchema = new mongoose.Schema({
  code: { type: String, required: true, unique: true, trim: true, uppercase: true, maxlength: 32 },
  name: { type: String, required: true, unique: true, trim: true, maxlength: 160 },
  type: { type: String, enum: ['Store', 'Warehouse'], required: true },
  city: { type: String, required: true, trim: true, maxlength: 120 },
  address: { type: String, trim: true, maxlength: 300 },
  isActive: { type: Boolean, default: true },
}, { timestamps: true });

export default mongoose.model('Location', locationSchema);