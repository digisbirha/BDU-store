import mongoose from 'mongoose';

const referenceTypeSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      unique: true
    },
    description: String,
    category: String
  },
  { timestamps: true }
);

export default mongoose.model('ReferenceType', referenceTypeSchema);
