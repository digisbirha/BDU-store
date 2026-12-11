import fs from 'fs-extra';
import path from 'path';
import { exec } from 'child_process';
import { promisify } from 'util';
import BackupMetadata from '../models/BackupMetadata.js';
import AuditLog from '../models/AuditLog.js';
import mongoose from 'mongoose';

const execAsync = promisify(exec);

const BACKUP_DIR = path.join(process.cwd(), 'server', 'backups');

export const restoreBackup = async (backupId, user, options = {}) => {
  if (user.role !== 'ADMIN') {
    throw Object.assign(new Error('Only administrators can restore backups.'), { statusCode: 403 });
  }

  const metadata = await BackupMetadata.findById(backupId);
  if (!metadata) throw Object.assign(new Error('Backup not found.'), { statusCode: 404 });

  if (!metadata.isRestorable) {
    throw Object.assign(new Error('This backup is not verified and cannot be restored.'), { statusCode: 400 });
  }

  const startTime = Date.now();
  let restoreStatus = 'SUCCESS';
  let restoreDetails = 'Restore completed successfully.';

  try {
    // Verify backup integrity before restoration
    const dumpPath = path.join(metadata.backupPath, 'dump');
    if (!(await fs.pathExists(dumpPath))) {
      throw new Error('Backup dump directory not found. Backup may be corrupted.');
    }

    // Get MongoDB connection string
    const mongoUri = process.env.MONGO_URI || process.env.MONGODB_URI || 'mongodb://localhost:27017/bdu_store';
    const mongoPassword = process.env.MONGODB_PASSWORD || '';

    // If restoring to a different database (for testing/staging)
    let targetUri = mongoUri;
    if (options.targetDatabase) {
      const url = new URL(mongoUri);
      url.pathname = `/${options.targetDatabase}`;
      targetUri = url.toString();
    }

    // Pre-restore verification: Verify we can connect to the target database
    const client = new (await import('mongodb')).MongoClient(targetUri);
    try {
      await client.connect();
      const admin = client.db('admin');
      await admin.command({ ping: 1 });
    } finally {
      await client.close();
    }

    // Execute mongorestore
    const mongoRestoreCmd = `mongorestore --uri "${targetUri}" "${dumpPath}" --verbose`;
    await execAsync(mongoRestoreCmd, { maxBuffer: 50 * 1024 * 1024 });

    // Post-restore verification: Verify data integrity
    const verifyClient = new (await import('mongodb')).MongoClient(targetUri);
    try {
      await verifyClient.connect();
      const db = verifyClient.db();
      const collections = await db.listCollections().toArray();

      if (collections.length === 0) {
        throw new Error('Restore validation failed: no collections found in restored database.');
      }

      // Count documents in critical collections
      const criticalCollections = ['users', 'requests', 'inventory', 'transactions'];
      let restoredDocumentCount = 0;

      for (const collName of criticalCollections) {
        const coll = db.collection(collName);
        const count = await coll.countDocuments();
        restoredDocumentCount += count;
      }

      if (restoredDocumentCount === 0) {
        throw new Error('Restore validation failed: no critical data found in restored database.');
      }
    } finally {
      await verifyClient.close();
    }

    // Record restore attempt in metadata
    await BackupMetadata.findByIdAndUpdate(backupId, {
      $push: {
        restoreAttempts: {
          restoreBy: user._id,
          restoreDate: new Date(),
          status: restoreStatus,
          details: restoreDetails,
        },
      },
    });

    // Create audit log
    await AuditLog.create({
      actor: user._id,
      actorRole: user.role,
      actorDepartment: user.department,
      action: 'backup.restored',
      entity: 'BackupMetadata',
      entityId: backupId,
      previousValue: null,
      newValue: { backupId: metadata.backupName, targetDatabase: options.targetDatabase || 'production' },
      description: `Backup '${metadata.backupName}' restored successfully. Duration: ${Date.now() - startTime}ms.`,
    });

    return {
      success: true,
      message: 'Backup restored successfully.',
      duration: Date.now() - startTime,
      backupName: metadata.backupName,
    };
  } catch (error) {
    restoreStatus = 'FAILED';
    restoreDetails = error.message;

    // Record failed restore attempt
    await BackupMetadata.findByIdAndUpdate(backupId, {
      $push: {
        restoreAttempts: {
          restoreBy: user._id,
          restoreDate: new Date(),
          status: restoreStatus,
          details: restoreDetails,
        },
      },
    });

    // Create audit log for failed restore
    await AuditLog.create({
      actor: user._id,
      actorRole: user.role,
      actorDepartment: user.department,
      action: 'backup.restore_failed',
      entity: 'BackupMetadata',
      entityId: backupId,
      previousValue: null,
      newValue: { backupId: metadata.backupName, error: restoreDetails },
      description: `Backup restoration failed: ${restoreDetails}`,
    });

    throw error;
  }
};

export const getRestoreHistory = async (backupId, user) => {
  if (user.role !== 'ADMIN') {
    throw Object.assign(new Error('Only administrators can view restore history.'), { statusCode: 403 });
  }

  const metadata = await BackupMetadata.findById(backupId).populate('restoreAttempts.restoreBy', 'name email').lean();
  if (!metadata) throw Object.assign(new Error('Backup not found.'), { statusCode: 404 });

  return metadata.restoreAttempts || [];
};

export default { restoreBackup, getRestoreHistory };
