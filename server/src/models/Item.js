import mongoose from 'mongoose';

const itemSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true
    },
    code: {
      type: String,
      required: true,
      unique: true
    },
    description: String,
    unitCost: {
      type: Number,
      min: 0,
      default: 0,
    },
    imageUrl: {
      type: String,
      trim: true,
      maxlength: 1000,
      validate: {
        validator: (value) => !value || /^https?:\/\//i.test(value),
        message: 'Item image URL must use http or https.',
      },
      default: '',
    },
    category: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Category',
      required: true
    },
    unit: {
      type: String,
      required: true
    },
    materialType: {
      type: String,
      enum: ['consumable', 'non_consumable'],
      required: true
    },
    isActive: {
      type: Boolean,
      default: true
    }
  },
  { timestamps: true }
);

export default mongoose.model('Item', itemSchema);
