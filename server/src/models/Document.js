import mongoose from 'mongoose';

const documentSchema = new mongoose.Schema(
  {
    documentNumber: { type: String, unique: true, sparse: true, trim: true },
    fileName: {
      type: String,
      required: true
    },
    filePath: {
      type: String,
      required: true
    },
    fileSize: { type: Number, min: 0 },
    originalName: { type: String, required: true, trim: true, maxlength: 255 },
    fileType: String,
    referenceType: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'ReferenceType'
    },
    reference: {
      type: mongoose.Schema.Types.ObjectId,
      refPath: 'referenceModel'
    },
    referenceModel: {
      type: String,
      enum: ['MaterialRequest', 'Inventory', 'StockTransaction']
    },
    uploadedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    uploadDate: {
      type: Date,
      default: Date.now
    },
    metadata: { type: mongoose.Schema.Types.Mixed, default: {} },
  },
  { timestamps: true }
);

documentSchema.index(
  { reference: 1, referenceModel: 1, 'metadata.type': 1 },
  { unique: true, partialFilterExpression: { 'metadata.type': 'issue_slip' } },
);
documentSchema.index(
  { reference: 1, 'metadata.type': 1 },
  {
    unique: true,
    partialFilterExpression: {
      referenceModel: 'MaterialRequest',
      'metadata.type': 'request_pick_list',
    },
  },
);

export default mongoose.model('Document', documentSchema);
