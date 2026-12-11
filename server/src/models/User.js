import mongoose from 'mongoose';
import bcryptjs from 'bcryptjs';
import { PERMISSIONS, ROLES } from '../config/roles.js';
import { USER_STATUSES } from '../constants/statuses.js';
import { DEPARTMENTS } from '../../../shared/departments.js';

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true
    },
    email: {
      type: String,
      required: true,
      trim: true,
      lowercase: true,
      maxlength: 254,
      unique: true
    },
    phone: {
      type: String,
      trim: true,
      maxlength: 40,
      default: ''
    },
    profilePhoto: {
      type: String,
      default: ''
    },
    password: {
      type: String,
      required: true,
      select: false
    },
    passwordChangedAt: Date,
    sessionVersion: {
      type: Number,
      default: 0,
      min: 0,
    },
    lastLogin: Date,
    role: {
      type: String,
      enum: Object.values(ROLES),
      required: true
    },
    department: {
      type: String,
      enum: DEPARTMENTS,
      default: null
    },
    permissions: {
      type: [String],
      enum: PERMISSIONS,
      default: undefined
    },
    employeeId: {
      type: String,
      trim: true,
      sparse: true,
      unique: true
    },
    status: {
      type: String,
      enum: Object.values(USER_STATUSES),
      default: USER_STATUSES.ACTIVE
    },
    requestedRole: {
      type: String,
      enum: Object.values(ROLES),
      default: ROLES.REQUESTER
    },
    approvedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    approvedAt: Date,
    rejectedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    rejectedAt: Date,
    rejectionReason: String,
    specialization: {
      type: String,
      default: null
    },
    isActive: {
      type: Boolean,
      default: true
    },
    passwordResetTokenHash: {
      type: String,
      select: false
    },
    passwordResetExpires: {
      type: Date,
      select: false
    }
  },
  { timestamps: true }
);

userSchema.methods.matchPassword = function (candidatePassword) {
  return bcryptjs.compare(candidatePassword, this.password);
};

userSchema.index(
  { role: 1, department: 1 },
  { unique: true, partialFilterExpression: { role: ROLES.HEAD, isActive: true } },
);

export default mongoose.model('User', userSchema);
