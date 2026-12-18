import { useState, useEffect, useCallback } from 'react';
import {
  AlertTriangle,
  CalendarDays,
  Check,
  CheckCircle2,
  CloudUpload,
  Database,
  Download,
  FileArchive,
  Info,
  RefreshCw,
  ShieldCheck,
  Trash2,
  Upload,
  Eye,
  EyeOff,
  Loader,
} from 'lucide-react';
import backupService from '../../services/backupService.js';
import { useAuth } from '../../hooks/useAuth';
import { ROLE_PERMISSIONS } from '../../../../shared/rolePermissions.js';

function ActionCard({ Icon, title, description, children, tone = 'blue' }) {
  const tones = { blue: 'bg-blue-50 text-blue-600', green: 'bg-emerald-50 text-emerald-600', violet: 'bg-violet-50 text-violet-600' };
  return (
    <section className="rounded-lg border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
      <div className="flex items-start gap-3">
        <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full ${tones[tone]}`}>
          <Icon className="h-5 w-5" />
        </span>
        <div>
          <h2 className="text-xs font-extrabold text-slate-800">{title}</h2>
          <p className="mt-1 text-[9px] text-slate-500">{description}</p>
        </div>
      </div>
      {children}
    </section>
  );
}

function RestoreModal({ backup, onClose, onRestore, canRestore }) {
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isRestoring, setIsRestoring] = useState(false);
  const [error, setError] = useState('');

  const handleRestore = async () => {
    if (!password) {
      setError('Password is required to confirm restore.');
      return;
    }

    setIsRestoring(true);
    setError('');
    try {
      await onRestore(backup._id, password);
      onClose();
    } catch (err) {
      setError(err.message || 'Restore failed. Please try again.');
    } finally {
      setIsRestoring(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-50 p-4">
      <div role="dialog" aria-modal="true" aria-labelledby="restore-backup-title" className="w-full max-w-md rounded-xl border border-slate-200 bg-white p-6 shadow-2xl">
        <h3 id="restore-backup-title" className="text-lg font-bold text-slate-900">Restore Backup</h3>
        <p className="mt-1 text-sm text-slate-600">
          Restoring <strong>{backup.backupName}</strong>. This action cannot be undone.
        </p>

        <div className="mt-4">
          <label className="block text-sm font-bold text-slate-700 mb-2">
            Confirm Admin Password
          </label>
          <div className="relative">
            <input
              type={showPassword ? 'text' : 'password'}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              disabled={!canRestore || isRestoring}
              autoComplete="current-password"
              className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:border-blue-500 disabled:bg-slate-50"
              placeholder="Enter your password"
            />
            <button
              type="button"
              onClick={() => setShowPassword(!showPassword)}
              aria-label={showPassword ? 'Hide password' : 'Show password'}
              className="absolute right-3 top-2.5 text-slate-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
            >
              {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
            </button>
          </div>
        </div>

        {error && <p role="alert" className="mt-3 text-sm text-red-600">{error}</p>}

        <div className="mt-6 flex gap-3">
          <button
            type="button"
            onClick={onClose}
            disabled={isRestoring}
            className="flex-1 rounded-md border border-slate-300 px-4 py-2 text-sm font-bold text-slate-700 hover:bg-slate-50"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleRestore}
            disabled={isRestoring || !canRestore || !password}
            className="flex-1 flex items-center justify-center gap-2 rounded-md bg-amber-600 px-4 py-2 text-sm font-bold text-white hover:bg-amber-700 disabled:opacity-50"
          >
            {isRestoring && <Loader className="h-4 w-4 animate-spin" />}
            {isRestoring ? 'Restoring...' : 'Confirm Restore'}
          </button>
        </div>
      </div>
    </div>
  );
}

export default function BackupRestoreView() {
  const { user } = useAuth();
  const allowedPermissions = ROLE_PERMISSIONS[user?.role] || [];
  const effectivePermissions = Array.isArray(user?.permissions)
    ? user.permissions.filter((permission) => allowedPermissions.includes(permission))
    : allowedPermissions;
  const canManageBackups = user?.role === 'admin' && effectivePermissions.includes('settings.manage');
  const [backups, setBackups] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [creating, setCreating] = useState(false);
  const [verifying, setVerifying] = useState(null);
  const [deleteConfirm, setDeleteConfirm] = useState(null);
  const [restoreBackup, setRestoreBackup] = useState(null);
  const [selectedBackupId, setSelectedBackupId] = useState('');
  const [lastBackup, setLastBackup] = useState(null);
  const [successMessage, setSuccessMessage] = useState('');
  const [retentionDays, setRetentionDays] = useState(30);
  const [deletingId, setDeletingId] = useState('');

  const selectClass = 'mt-1.5 h-8 w-full rounded-md border border-slate-200 bg-white px-2 text-[10px] text-slate-700 outline-none focus:border-blue-500';
  const backupScope = 'Material requests, approvals, inventory, documents, transactions, user roles, audit logs, and report configuration.';

  const refreshBackups = useCallback(async () => {
    try {
      setLoading(true);
      setError('');
      const response = await backupService.listBackups();
      const data = Array.isArray(response.data) ? response.data : [];
      setBackups(data);
      setLastBackup(data[0] || null);
      setSelectedBackupId((current) => current && data.some((backup) => backup._id === current && backup.isRestorable) ? current : '');
    } catch (err) {
      setError(err.message || 'Failed to load backups.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { void refreshBackups(); }, [refreshBackups]);

  const handleCreateBackup = async () => {
    try {
      setCreating(true);
      setError('');
      setSuccessMessage('');
      const response = await backupService.createBackup({ retentionDays, compressed: false, encrypted: false });
      await refreshBackups();
      setSuccessMessage(response.message || 'Backup created successfully.');
    } catch (err) {
      setError(err.message || 'Failed to create backup.');
    } finally {
      setCreating(false);
    }
  };

  const handleVerify = async (backupId) => {
    try {
      setVerifying(backupId);
      setError('');
      setSuccessMessage('');
      const response = await backupService.verifyBackup(backupId);
      await refreshBackups();
      setSuccessMessage(response.message || 'Backup verification completed.');
    } catch (err) {
      setError(err.message || 'Verification failed.');
    } finally {
      setVerifying(null);
    }
  };

  const handleRestore = async (backupId, password) => {
    try {
      await backupService.restoreBackup(backupId, password);
      setRestoreBackup(null);
      await refreshBackups();
      setSuccessMessage('Backup restored successfully.');
      setTimeout(() => setSuccessMessage(''), 3000);
    } catch (err) {
      throw new Error(err.message || 'Restore failed.');
    }
  };

  const handleDelete = async (backupId) => {
    try {
      setDeletingId(backupId);
      setError('');
      setSuccessMessage('');
      await backupService.deleteBackup(backupId);
      await refreshBackups();
      setDeleteConfirm(null);
      setSuccessMessage('Backup deleted successfully.');
    } catch (err) {
      setError(err.message || 'Failed to delete backup.');
    } finally {
      setDeletingId('');
    }
  };

  const formatDate = (date) => new Date(date).toLocaleString();
  const formatSize = (bytes) => {
    const units = ['B', 'KB', 'MB', 'GB'];
    let size = bytes;
    let unitIndex = 0;
    while (size >= 1024 && unitIndex < units.length - 1) {
      size /= 1024;
      unitIndex++;
    }
    return `${size.toFixed(2)} ${units[unitIndex]}`;
  };

  return (
    <div className="min-h-[calc(100vh-72px)] bg-[#f7faff] p-4 sm:p-5 lg:p-7">
      <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
        <div>
          <div className="mb-2 flex items-center gap-2 text-[10px] font-semibold text-slate-400">
            <span>Dashboard</span>
            <span>›</span>
            <span>System Settings</span>
            <span>›</span>
            <span className="text-blue-600">Backup & Restore</span>
          </div>
          <h1 className="text-2xl font-extrabold tracking-tight text-slate-900">Backup & Restore</h1>
          <p className="mt-1 text-xs text-slate-500">Secure your smart store data with regular backups and controlled restoration.</p>
        </div>
        {successMessage && (
          <span className="flex items-center gap-1 text-[10px] font-bold text-emerald-600">
            <CheckCircle2 className="h-4 w-4" />
            {successMessage}
          </span>
        )}
        {error && (
          <span className="flex items-center gap-1 text-[10px] font-bold text-red-600">
            <AlertTriangle className="h-4 w-4" />
            {error}
          </span>
        )}
      </div>

      <div className={`mb-4 flex flex-wrap items-center gap-2 rounded-lg border px-4 py-3 text-xs ${canManageBackups ? 'border-blue-100 bg-blue-50/70' : 'border-amber-200 bg-amber-50'}`}>
        <ShieldCheck className={`h-4 w-4 ${canManageBackups ? 'text-blue-700' : 'text-amber-700'}`} aria-hidden="true" />
        <span className="font-bold text-slate-800">Active role: {user?.role === 'admin' ? 'Administrator' : user?.role || 'Unknown'}</span>
        <span className="text-slate-400" aria-hidden="true">·</span>
        <span className={`font-semibold ${canManageBackups ? 'text-blue-800' : 'text-amber-800'}`}>{canManageBackups ? 'settings.manage enabled' : 'settings.manage permission required'}</span>
      </div>

      <div className="grid gap-4 xl:grid-cols-3">
        <ActionCard Icon={CloudUpload} title="Create Backup" description="Create a new backup of your system data." tone="blue">
          <div className="mt-4 space-y-3 text-[10px] text-slate-600">
            <div>
              <p>
                <b>Last Backup</b>
              </p>
              <strong className="mt-1 block text-xs text-slate-800">
                {lastBackup ? formatDate(lastBackup.createdAt) : 'No backups yet'}
              </strong>
            </div>
            {lastBackup && <p><b>Size:</b> {formatSize(lastBackup.size)}</p>}
            <label className="block text-[10px] font-bold text-slate-700">
              Retention period
              <select value={retentionDays} onChange={(event) => setRetentionDays(Number(event.target.value))} disabled={!canManageBackups || creating} className={selectClass}>
                {[7, 14, 30, 60, 90].map((days) => <option key={days} value={days}>{days} days</option>)}
              </select>
            </label>
            <p className="rounded-md border border-amber-100 bg-amber-50 px-2.5 py-2 text-[9px] leading-4 text-amber-900">This installation stores uncompressed, unencrypted database dumps. Restrict access to the server backup folder.</p>
            <button
              type="button"
              onClick={handleCreateBackup}
              disabled={creating || !canManageBackups}
              className="flex h-9 w-full items-center justify-center gap-2 rounded-md bg-blue-700 text-sm font-bold text-white hover:bg-blue-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {creating && <Loader className="h-3.5 w-3.5 animate-spin" />}
              <Upload className="h-3.5 w-3.5" />
              {creating ? 'Creating...' : 'Create Now'}
            </button>
          </div>
        </ActionCard>

        <ActionCard Icon={CalendarDays} title="Backup Status" description="View current backup configuration." tone="green">
          <div className="mt-4 space-y-2 text-[10px] text-slate-600">
            <div className="flex justify-between">
              <b>Total Backups</b>
              <span className="font-bold text-slate-800">{backups.length}</span>
            </div>
            <div className="flex justify-between">
              <span>Verified</span>
              <b>{backups.filter((b) => b.verificationStatus === 'VERIFIED').length}</b>
            </div>
            <div className="flex justify-between">
              <span>Restorable</span>
              <b>{backups.filter((b) => b.isRestorable).length}</b>
            </div>
            <div className="flex justify-between">
              <span>Total Size</span>
              <b>{formatSize(backups.reduce((sum, b) => sum + b.size, 0))}</b>
            </div>
          </div>
        </ActionCard>

        <ActionCard Icon={Database} title="Restore Data" description="Restore your system to a previous state." tone="violet">
          <div className="mt-4 space-y-3 text-[10px] text-slate-600">
            <p className="text-[9px]">
              <b>⚠️ Warning:</b> Restoring will overwrite current data. This action cannot be undone.
            </p>
            <select value={selectedBackupId} onChange={(event) => setSelectedBackupId(event.target.value)} disabled={!canManageBackups || loading} className={selectClass}>
              <option value="">Select a backup to restore</option>
              {backups
                .filter((b) => b.isRestorable)
                .map((b) => (
                  <option key={b._id} value={b._id}>
                    {b.backupName}
                  </option>
                ))}
            </select>
            <button
              type="button"
              disabled={!selectedBackupId || !canManageBackups || loading}
              onClick={() => setRestoreBackup(backups.find((backup) => backup._id === selectedBackupId))}
              className="flex h-8 w-full items-center justify-center gap-2 rounded-md border border-violet-300 text-[10px] font-bold text-violet-700 hover:bg-violet-50 disabled:opacity-50"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              Restore Selected
            </button>
          </div>
        </ActionCard>
      </div>

      {/* Recent Backups Table */}
      <div className="mt-4 rounded-lg border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
        <div className="mb-4 flex items-center justify-between">
          <div>
            <h2 className="text-xs font-extrabold text-slate-800">Recent Backups</h2>
            <p className="mt-1 text-[9px] text-slate-500">List of the most recent system backups.</p>
          </div>
          <button type="button" onClick={() => void refreshBackups()} disabled={loading} className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 px-3 py-2 text-xs font-bold text-blue-700 hover:bg-blue-50 disabled:cursor-wait disabled:opacity-50">
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />Refresh
          </button>
        </div>

        {loading ? (
          <div className="flex justify-center py-8">
            <Loader className="h-6 w-6 animate-spin text-blue-600" />
          </div>
        ) : backups.length === 0 ? (
          <p className="py-8 text-center text-sm text-slate-500">No backups found. Create one now to get started.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[750px] text-left text-[9px]">
              <thead className="bg-slate-50 text-slate-600">
                <tr>
                  {['#', 'Backup Name', 'Type', 'Date & Time', 'Size', 'Status', 'Verification', 'Actions'].map((heading) => (
                    <th key={heading} className="px-2 py-2 font-extrabold">
                      {heading}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {backups.map((backup, index) => (
                  <tr key={backup._id} className="border-t border-slate-100">
                    <td className="px-2 py-2 text-slate-500">{index + 1}</td>
                    <td className="px-2 py-2 font-semibold text-slate-700 max-w-[150px] truncate">{backup.backupName}</td>
                    <td className="px-2 py-2 text-slate-600">{backup.backupType}</td>
                    <td className="whitespace-nowrap px-2 py-2 text-slate-600">{formatDate(backup.createdAt)}</td>
                    <td className="px-2 py-2 text-slate-600">{formatSize(backup.size)}</td>
                    <td className="px-2 py-2">
                      <span className={`flex w-fit items-center gap-1 rounded px-1.5 py-1 font-bold ${backup.isRestorable ? 'bg-emerald-50 text-emerald-700' : backup.verificationStatus === 'PENDING' ? 'bg-amber-50 text-amber-800' : 'bg-rose-50 text-rose-700'}`}>
                        {backup.isRestorable ? <CheckCircle2 className="h-3 w-3" /> : <AlertTriangle className="h-3 w-3" />}
                        {backup.isRestorable ? 'Restorable' : backup.verificationStatus === 'PENDING' ? 'Pending' : 'Unavailable'}
                      </span>
                    </td>
                    <td className="px-2 py-2">
                      <span
                        className={`flex w-fit items-center gap-1 rounded px-1.5 py-1 text-[8px] font-bold ${
                          backup.verificationStatus === 'VERIFIED'
                            ? 'bg-emerald-50 text-emerald-700'
                            : backup.verificationStatus === 'PENDING'
                              ? 'bg-yellow-50 text-yellow-700'
                              : 'bg-red-50 text-red-700'
                        }`}
                      >
                        {backup.verificationStatus}
                      </span>
                    </td>
                    <td className="px-2 py-2 space-x-1 flex">
                      {backup.verificationStatus !== 'VERIFIED' && (
                        <button
                          type="button"
                          onClick={() => handleVerify(backup._id)}
                          disabled={verifying === backup._id || !canManageBackups}
                          className="rounded p-1 text-blue-600 hover:bg-blue-50 hover:text-blue-800 disabled:cursor-not-allowed disabled:opacity-50"
                          title={backup.verificationStatus === 'PENDING' ? 'Verify backup' : 'Retry verification'}
                          aria-label={`${backup.verificationStatus === 'PENDING' ? 'Verify' : 'Retry verification for'} ${backup.backupName}`}
                        >
                          {verifying === backup._id ? <Loader className="h-3.5 w-3.5 animate-spin" /> : <Check className="h-3.5 w-3.5" />}
                        </button>
                      )}
                      {backup.isRestorable && (
                        <button
                          type="button"
                          onClick={() => setRestoreBackup(backup)}
                          disabled={!canManageBackups}
                          className="rounded p-1 text-amber-600 hover:bg-amber-50 hover:text-amber-800 disabled:cursor-not-allowed disabled:opacity-50"
                          title="Restore backup"
                          aria-label={`Restore ${backup.backupName}`}
                        >
                          <RefreshCw className="h-3.5 w-3.5" />
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => setDeleteConfirm(backup._id)}
                        disabled={!canManageBackups || deletingId === backup._id}
                        className="rounded p-1 text-rose-500 hover:bg-rose-50 hover:text-rose-700 disabled:cursor-not-allowed disabled:opacity-50"
                        title="Delete backup"
                        aria-label={`Delete ${backup.backupName}`}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Backup Info */}
      <div className="mt-4 flex items-center justify-between gap-3 rounded-md border border-blue-100 bg-blue-50 px-3 py-2 text-[9px] text-blue-700">
        <span className="flex items-center gap-2">
          <FileArchive className="h-3.5 w-3.5" />
          Backup scope: {backupScope}
        </span>
      </div>

      {/* Restore Modal */}
      {restoreBackup && <RestoreModal backup={restoreBackup} canRestore={canManageBackups} onClose={() => setRestoreBackup(null)} onRestore={handleRestore} />}

      {/* Delete Confirmation Modal */}
      {deleteConfirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-50 p-4">
          <div className="rounded-lg bg-white p-6 shadow-lg w-full max-w-md">
            <h3 className="text-lg font-bold text-slate-900">Delete Backup?</h3>
            <p className="mt-2 text-sm text-slate-600">This action cannot be undone.</p>
            <div className="mt-6 flex gap-3">
              <button
                type="button"
                onClick={() => setDeleteConfirm(null)}
                disabled={deletingId === deleteConfirm}
                className="flex-1 rounded-md border border-slate-300 px-4 py-2 text-sm font-bold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  void handleDelete(deleteConfirm);
                }}
                disabled={deletingId === deleteConfirm || !canManageBackups}
                className="flex-1 rounded-md bg-red-600 px-4 py-2 text-sm font-bold text-white hover:bg-red-700 disabled:cursor-wait disabled:opacity-50"
              >
                {deletingId === deleteConfirm ? 'Deleting...' : 'Delete'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
