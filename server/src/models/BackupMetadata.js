import mongoose from 'mongoose';

const backupMetadataSchema = new mongoose.Schema(
  {
    backupName: { type: String, required: true, unique: true, trim: true },
    backupPath: { type: String, required: true },
    backupType: { type: String, enum: ['FULL', 'DATABASE_ONLY', 'SCHEDULED', 'MANUAL'], default: 'FULL' },
    size: { type: Number, required: true },
    compressed: { type: Boolean, default: false },
    encrypted: { type: Boolean, default: false },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    createdAt: { type: Date, default: Date.now },
    verificationStatus: { type: String, enum: ['PENDING', 'VERIFIED', 'FAILED', 'CORRUPTED'], default: 'PENDING' },
    verificationDate: Date,
    verificationDetails: {
      collectionCount: Number,
      documentCount: Number,
      checksumSha256: String,
    },
    retentionDays: { type: Number, default: 30 },
    expiresAt: { type: Date, index: true },
    isRestorable: { type: Boolean, default: false },
    restoreAttempts: [
      {
        restoreBy: mongoose.Schema.Types.ObjectId,
        restoreDate: Date,
        status: String,
        details: String,
      },
    ],
  },
  { timestamps: true }
);

export default mongoose.model('BackupMetadata', backupMetadataSchema);
