import {
  createBackup,
  verifyBackup,
  listBackups,
  deleteBackup,
  getBackupDetails,
} from '../services/backupService.js';
import { restoreBackup, getRestoreHistory } from '../services/restoreService.js';
import User from '../models/User.js';

export const createBackupController = async (req, res, next) => {
  try {
    const { backupType = 'MANUAL', compressed = false, encrypted = false, retentionDays = 30 } = req.body;

    const backup = await createBackup(req.user, {
      backupType,
      compressed,
      encrypted,
      retentionDays,
    });

    // Immediately verify the backup
    try {
      await verifyBackup(backup._id);
    } catch (verifyError) {
      console.error('Backup verification failed:', verifyError);
    }

    res.status(201).json({
      success: true,
      message: 'Backup created successfully.',
      data: backup,
    });
  } catch (error) {
    next(error);
  }
};

export const listBackupsController = async (req, res, next) => {
  try {
    const { status, type } = req.query;
    const backups = await listBackups(req.user, {
      verificationStatus: status,
      backupType: type,
    });

    res.json({
      success: true,
      data: backups,
    });
  } catch (error) {
    next(error);
  }
};

export const getBackupDetailsController = async (req, res, next) => {
  try {
    const backup = await getBackupDetails(req.params.backupId, req.user);
    res.json({
      success: true,
      data: backup,
    });
  } catch (error) {
    next(error);
  }
};

export const verifyBackupController = async (req, res, next) => {
  try {
    const verified = await verifyBackup(req.params.backupId);
    res.json({
      success: true,
      message: 'Backup verified successfully.',
      data: verified,
    });
  } catch (error) {
    next(error);
  }
};

export const deleteBackupController = async (req, res, next) => {
  try {
    const result = await deleteBackup(req.params.backupId, req.user);
    res.json({
      success: true,
      message: result.message,
    });
  } catch (error) {
    next(error);
  }
};

export const restoreBackupController = async (req, res, next) => {
  try {
    const { targetDatabase, confirmPassword } = req.body;

    // Require confirmation password for restore operations
    if (!confirmPassword) {
      return res.status(400).json({
        success: false,
        message: 'Confirmation password is required for restore operations.',
      });
    }

    const user = await User.findById(req.user._id).select('+password');
    if (!user || !(await user.matchPassword(confirmPassword))) {
      return res.status(401).json({ success: false, message: 'The administrator password is incorrect.' });
    }

    const result = await restoreBackup(req.params.backupId, user, {
      targetDatabase,
    });

    res.json({
      success: true,
      message: result.message,
      data: {
        duration: result.duration,
        backupName: result.backupName,
      },
    });
  } catch (error) {
    next(error);
  }
};

export const getRestoreHistoryController = async (req, res, next) => {
  try {
    const history = await getRestoreHistory(req.params.backupId, req.user);
    res.json({
      success: true,
      data: history,
    });
  } catch (error) {
    next(error);
  }
};

export default {
  createBackupController,
  listBackupsController,
  getBackupDetailsController,
  verifyBackupController,
  deleteBackupController,
  restoreBackupController,
  getRestoreHistoryController,
};
