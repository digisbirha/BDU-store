import mongoose from 'mongoose';

const approvalSchema = new mongoose.Schema(
  {
    request: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'MaterialRequest',
      required: true
    },
    approver: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true
    },
    approverRole: {
      type: String,
      required: true
    },
    department: String,
    action: { type: String, enum: ['approve', 'reject', 'authorize', 'print'], trim: true },
    previousStatus: String,
    newStatus: String,
    status: {
      type: String,
      enum: ['pending', 'approved', 'rejected'],
      default: 'pending'
    },
    comments: String,
    approvalDate: {
      type: Date,
      default: Date.now
    }
  },
  { timestamps: true }
);

approvalSchema.index({ request: 1, approvalDate: -1 });

export default mongoose.model('Approval', approvalSchema);
