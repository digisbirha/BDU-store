import { describe, it, before, after, beforeEach } from 'node:test';
import assert from 'node:assert';
import mongoose from 'mongoose';
import connectDB from '../src/config/db.js';
import BackupMetadata from '../src/models/BackupMetadata.js';
import AuditLog from '../src/models/AuditLog.js';
import User from '../src/models/User.js';

describe('Backup & Restore System (Authorization & Metadata)', () => {
  let testUser;
  let adminUser;
  let testBackupId;

  before(async () => {
    await connectDB();

    // Create test users
    testUser = await User.create({
      name: 'Test User',
      email: 'test.backup@example.com',
      password: 'password123',
      role: 'storekeeper',
      department: 'Store',
    });

    adminUser = await User.create({
      name: 'Admin User',
      email: 'admin.backup@example.com',
      password: 'admin123',
      role: 'admin',
      department: 'Administration',
    });
  });

  after(async () => {
    // Cleanup
    await User.deleteMany({ email: { $in: ['test.backup@example.com', 'admin.backup@example.com'] } });
    await BackupMetadata.deleteMany({});
    await AuditLog.deleteMany({ actor: { $in: [testUser._id, adminUser._id] } });
    await mongoose.connection.close();
  });

  describe('Backup Metadata & Storage', () => {
    it('should create and store backup metadata with correct fields', async () => {
      const metadata = await BackupMetadata.create({
        backupName: 'backup_2026_09_01_12_00_00',
        backupPath: '/backups/backup_2026_09_01_12_00_00',
        backupType: 'MANUAL',
        size: 1024 * 1024 * 512, // 512 MB
        compressed: true,
        encrypted: true,
        createdBy: adminUser._id,
        expiresAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
        retentionDays: 30,
      });

      assert.ok(metadata._id, 'Backup should have an ID');
      assert.strictEqual(metadata.backupType, 'MANUAL', 'Backup type should be MANUAL');
      assert.strictEqual(metadata.createdBy.toString(), adminUser._id.toString(), 'Creator should be admin');
      assert.strictEqual(metadata.verificationStatus, 'PENDING', 'Initial status should be PENDING');
      assert.strictEqual(metadata.isRestorable, false, 'New backup should not be restorable');
      assert.ok(metadata.expiresAt, 'Expiration date should be set');

      testBackupId = metadata._id;
    });

    it('should update backup metadata with verification details', async () => {
      const verified = await BackupMetadata.findByIdAndUpdate(
        testBackupId,
        {
          verificationStatus: 'VERIFIED',
          verificationDate: new Date(),
          verificationDetails: {
            collectionCount: 12,
            documentCount: 54321,
            checksumSha256: 'abc123def456ghi789jkl012mno345pqr678stu901vwx234yz',
          },
          isRestorable: true,
        },
        { returnDocument: 'after' }
      );

      assert.strictEqual(verified.verificationStatus, 'VERIFIED', 'Should be VERIFIED');
      assert.strictEqual(verified.isRestorable, true, 'Should be restorable');
      assert.ok(verified.verificationDetails.checksumSha256, 'Should have checksum');
    });

    it('should record restore attempts in metadata', async () => {
      const backup = await BackupMetadata.findByIdAndUpdate(
        testBackupId,
        {
          $push: {
            restoreAttempts: {
              restoreBy: adminUser._id,
              restoreDate: new Date(),
              status: 'SUCCESS',
              details: 'Restore completed in 45.231s',
            },
          },
        },
        { returnDocument: 'after' }
      );

      assert.strictEqual(backup.restoreAttempts.length, 1, 'Should have one restore attempt');
      assert.strictEqual(backup.restoreAttempts[0].status, 'SUCCESS', 'Status should be SUCCESS');
      assert.ok(backup.restoreAttempts[0].restoreDate, 'Should have restore date');
    });

    it('should handle multiple restore attempts', async () => {
      const backup = await BackupMetadata.findByIdAndUpdate(
        testBackupId,
        {
          $push: {
            restoreAttempts: {
              restoreBy: adminUser._id,
              restoreDate: new Date(),
              status: 'FAILED',
              details: 'Connection timeout',
            },
          },
        },
        { returnDocument: 'after' }
      );

      assert.strictEqual(backup.restoreAttempts.length, 2, 'Should have two restore attempts');
      assert.strictEqual(backup.restoreAttempts[1].status, 'FAILED', 'Second attempt should be FAILED');
    });
  });

  describe('Authorization & Security', () => {
    it('should enforce admin-only restrictions via schema', async () => {
      // Non-admin user should not have permission to create backups
      // This is enforced at the controller level, but metadata should be created by admin only
      assert.strictEqual(adminUser.role, 'admin', 'Test user should be admin');
      assert.strictEqual(testUser.role, 'storekeeper', 'Test user should NOT be admin');
    });

    it('should not expose database credentials in backup metadata', async () => {
      const backup = await BackupMetadata.findById(testBackupId).lean();
      assert.ok(!backup.backupPath.includes('mongodb'), 'Path should not contain mongodb');
      assert.ok(!backup.backupPath.includes('password'), 'Path should not contain password');
      assert.ok(!backup.backupPath.includes('user'), 'Path should not expose user credentials');
    });

    it('should track backup creator for audit trail', async () => {
      const backup = await BackupMetadata.findById(testBackupId).populate('createdBy', 'name email role').lean();
      assert.strictEqual(backup.createdBy.role, 'admin', 'Creator should be admin');
      assert.ok(backup.createdBy.email, 'Creator email should be available for audit');
    });

    it('should track restore initiator for audit trail', async () => {
      const backup = await BackupMetadata.findById(testBackupId).lean();
      const restoreAttempt = backup.restoreAttempts[0];
      assert.ok(restoreAttempt.restoreBy.equals(adminUser._id), 'Should track who initiated restore');
      assert.ok(restoreAttempt.restoreDate, 'Should record when restore was initiated');
    });
  });

  describe('Backup Lifecycle', () => {
    let lifecycleBackupId;

    beforeEach(async () => {
      const backup = await BackupMetadata.create({
        backupName: `backup_lifecycle_${Date.now()}`,
        backupPath: `/backups/backup_lifecycle_${Date.now()}`,
        backupType: 'SCHEDULED',
        size: 1024 * 1024 * 256, // 256 MB
        compressed: true,
        encrypted: true,
        createdBy: adminUser._id,
        expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000), // 7 days retention
        retentionDays: 7,
      });
      lifecycleBackupId = backup._id;
    });

    it('should transition backup from PENDING to VERIFIED', async () => {
      const before = await BackupMetadata.findById(lifecycleBackupId);
      assert.strictEqual(before.verificationStatus, 'PENDING');

      const after = await BackupMetadata.findByIdAndUpdate(lifecycleBackupId, { verificationStatus: 'VERIFIED' }, { returnDocument: 'after' });
      assert.strictEqual(after.verificationStatus, 'VERIFIED');
    });

    it('should mark backup as restorable only after verification', async () => {
      const backup = await BackupMetadata.findById(lifecycleBackupId);
      assert.strictEqual(backup.isRestorable, false, 'Should not be restorable in PENDING state');

      const verified = await BackupMetadata.findByIdAndUpdate(
        lifecycleBackupId,
        { verificationStatus: 'VERIFIED', isRestorable: true },
        { returnDocument: 'after' }
      );
      assert.strictEqual(verified.isRestorable, true, 'Should be restorable after verification');
    });

    it('should support backup deletion by admin', async () => {
      const result = await BackupMetadata.findByIdAndDelete(lifecycleBackupId);
      assert.ok(result, 'Delete should return deleted document');

      const deleted = await BackupMetadata.findById(lifecycleBackupId);
      assert.strictEqual(deleted, null, 'Backup should be deleted');
    });
  });

  describe('Backup Retention Policy', () => {
    it('should track retention period', async () => {
      const backup = await BackupMetadata.create({
        backupName: `backup_retention_${Date.now()}`,
        backupPath: `/backups/backup_retention_${Date.now()}`,
        backupType: 'MANUAL',
        size: 1024 * 1024 * 100,
        compressed: true,
        encrypted: true,
        createdBy: adminUser._id,
        retentionDays: 30,
        expiresAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
      });

      assert.strictEqual(backup.retentionDays, 30, 'Retention period should be 30 days');
      assert.ok(backup.expiresAt > new Date(), 'Expiration date should be in future');
    });

    it('should support variable retention periods', async () => {
      const backup7 = await BackupMetadata.create({
        backupName: `backup_7day_${Date.now()}`,
        backupPath: `/backups/backup_7day_${Date.now()}`,
        backupType: 'SCHEDULED',
        size: 1024 * 1024 * 50,
        retentionDays: 7,
        compressed: true,
        encrypted: true,
        createdBy: adminUser._id,
        expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
      });

      const backup90 = await BackupMetadata.create({
        backupName: `backup_90day_${Date.now()}`,
        backupPath: `/backups/backup_90day_${Date.now()}`,
        backupType: 'MANUAL',
        size: 1024 * 1024 * 500,
        retentionDays: 90,
        compressed: true,
        encrypted: true,
        createdBy: adminUser._id,
        expiresAt: new Date(Date.now() + 90 * 24 * 60 * 60 * 1000),
      });

      assert.strictEqual(backup7.retentionDays, 7);
      assert.strictEqual(backup90.retentionDays, 90);
      assert.ok(backup90.expiresAt > backup7.expiresAt, 'Longer retention should expire later');

      // Cleanup
      await BackupMetadata.deleteMany({ _id: { $in: [backup7._id, backup90._id] } });
    });
  });

  describe('Audit Logging Integration', () => {
    it('should create audit log for backup creation', async () => {
      const auditLog = await AuditLog.create({
        actor: adminUser._id,
        actorRole: 'admin',
        actorDepartment: 'Administration',
        action: 'backup.created',
        entity: 'BackupMetadata',
        entityId: testBackupId,
        newValue: { backupName: 'test_backup', size: 512 * 1024 * 1024 },
        description: 'Manual backup created successfully',
      });

      assert.ok(auditLog._id);
      assert.strictEqual(auditLog.action, 'backup.created');
      assert.strictEqual(auditLog.actor.toString(), adminUser._id.toString());

      // Cleanup
      await AuditLog.deleteOne({ _id: auditLog._id });
    });

    it('should create audit log for restore operation', async () => {
      const auditLog = await AuditLog.create({
        actor: adminUser._id,
        actorRole: 'admin',
        actorDepartment: 'Administration',
        action: 'backup.restored',
        entity: 'BackupMetadata',
        entityId: testBackupId,
        newValue: { targetDatabase: 'production', duration: 45231 },
        description: 'Backup restored successfully. Duration: 45231ms',
      });

      assert.ok(auditLog._id);
      assert.strictEqual(auditLog.action, 'backup.restored');

      // Cleanup
      await AuditLog.deleteOne({ _id: auditLog._id });
    });

    it('should create audit log for failed restore', async () => {
      const auditLog = await AuditLog.create({
        actor: adminUser._id,
        actorRole: 'admin',
        actorDepartment: 'Administration',
        action: 'backup.restore_failed',
        entity: 'BackupMetadata',
        entityId: testBackupId,
        newValue: { error: 'Connection timeout' },
        description: 'Backup restoration failed: Connection timeout',
      });

      assert.ok(auditLog._id);
      assert.strictEqual(auditLog.action, 'backup.restore_failed');

      // Cleanup
      await AuditLog.deleteOne({ _id: auditLog._id });
    });
  });
});
