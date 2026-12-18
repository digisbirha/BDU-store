import mongoose from 'mongoose';
import bcryptjs from 'bcryptjs';
import { PERMISSIONS, ROLES } from '../config/roles.js';
import { USER_STATUSES } from '../constants/statuses.js';
import { DEPARTMENTS } from '../../../shared/departments.js';
import { ETHIOPIAN_PHONE_ERROR_MESSAGE, isValidEthiopianPhone } from '../../../shared/ethiopianPhone.js';

const actorProfileSchema = new mongoose.Schema({
  collegeOrFaculty: { type: String, trim: true, maxlength: 160 },
  officeBuildingAndRoom: { type: String, trim: true, maxlength: 160 },
  jobTitle: { type: String, trim: true, maxlength: 120 },
  defaultDeliveryStore: { type: String, trim: true, maxlength: 120 },
  managedDepartment: { type: String, enum: [...DEPARTMENTS, ''], default: '' },
  actingHeadDelegateId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
  approvalSignatureLabel: { type: String, trim: true, maxlength: 160 },
  autoNotifyUrgentRequests: { type: Boolean },
  propertyUnitName: { type: String, trim: true, maxlength: 160 },
  authorizationScope: { type: String, trim: true, maxlength: 300 },
  authorizationCodeOrStamp: { type: String, trim: true, maxlength: 120 },
  managedStores: { type: [{ type: String, trim: true, maxlength: 120 }], default: undefined },
  escalationAlertEnabled: { type: Boolean },
  issuanceDeskCode: { type: String, trim: true, maxlength: 80 },
  officeLocation: { type: String, trim: true, maxlength: 160 },
  clerkBadgeOrCode: { type: String, trim: true, maxlength: 120 },
  defaultFormHeaderInfo: { type: String, trim: true, maxlength: 500 },
  printPaperPreference: { type: String, enum: ['A4', 'A3', 'Letter'] },
  requireExplicitPrintConfirmation: { type: Boolean },
  assignedStoreName: { type: String, trim: true, maxlength: 160 },
  warehouseCode: { type: String, trim: true, maxlength: 80 },
  storekeeperStampOrSignOff: { type: String, trim: true, maxlength: 120 },
  authorizedItemCategories: { type: [{ type: String, trim: true, maxlength: 120 }], default: undefined },
  lowStockAlertThresholdEnabled: { type: Boolean },
}, { _id: false, strict: 'throw' });

const notificationPreferencesSchema = new mongoose.Schema({
  inApp: { type: Boolean, default: true },
  email: { type: Boolean, default: false },
  sms: { type: Boolean, default: false },
  weeklyDigest: { type: Boolean, default: true },
  profileVisible: { type: Boolean, default: true },
  telegramChatId: { type: String, trim: true, maxlength: 120, default: '' },
}, { _id: false });

const requesterProfileSchema = new mongoose.Schema({
  username: { type: String, trim: true, maxlength: 80, default: '' },
  alternateEmail: { type: String, trim: true, lowercase: true, maxlength: 254, default: '' },
  birthDate: { type: Date, default: null },
  gender: { type: String, enum: ['', 'Female', 'Male', 'Other'], default: '' },
  language: { type: String, enum: ['English', 'Amharic'], default: 'English' },
}, { _id: false, strict: 'throw' });

const securityMetaSchema = new mongoose.Schema({
  lastLoginAt: Date,
  passwordUpdatedAt: Date,
}, { _id: false });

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
      default: '',
      validate: {
        validator: (value) => !value || isValidEthiopianPhone(value),
        message: ETHIOPIAN_PHONE_ERROR_MESSAGE,
      },
    },
    profilePhoto: {
      type: String,
      default: ''
    },
    campus: {
      type: String,
      trim: true,
      maxlength: 120,
      default: ''
    },
    isProfileCompleted: {
      type: Boolean,
      default: false
    },
    notificationPreferences: {
      type: notificationPreferencesSchema,
      default: () => ({})
    },
    requesterProfile: {
      type: requesterProfileSchema,
      default: () => ({})
    },
    securityMeta: {
      type: securityMetaSchema,
      default: () => ({})
    },
    actorProfile: {
      type: actorProfileSchema,
      default: () => ({})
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
