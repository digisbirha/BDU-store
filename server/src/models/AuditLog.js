import mongoose from 'mongoose';

const auditLogSchema = new mongoose.Schema(
  {
    actor: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    actorRole: { type: String, required: true },
    actorDepartment: { type: String, default: null },
    action: { type: String, required: true },
    entity: { type: String, required: true },
    module: { type: String, default: null, index: true },
    severity: { type: String, enum: ['info', 'success', 'warning', 'error', 'critical'], default: 'info' },
    entityId: { type: mongoose.Schema.Types.ObjectId, required: true },
    previousValue: mongoose.Schema.Types.Mixed,
    newValue: mongoose.Schema.Types.Mixed,
    description: String,
    ipAddress: String,
  },
  { timestamps: true }
);

export default mongoose.model('AuditLog', auditLogSchema);
