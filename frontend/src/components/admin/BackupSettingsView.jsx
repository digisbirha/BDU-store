import { useState, useEffect } from 'react';
import { Check, CheckCircle2, Cloud, Database, Download, FileArchive, Info, MoreVertical, RefreshCw, Save, ShieldCheck, Upload, Loader, AlertTriangle } from 'lucide-react';
import backupService from '../../services/backupService.js';

const Metric = ({ icon: Icon, label, value, detail, tone }) => (
  <div className="rounded-lg border border-slate-200 p-3">
    <div className="flex items-center gap-3">
      <span className={`flex h-9 w-9 items-center justify-center rounded-md ${tone}`}>
        <Icon className="h-4 w-4" />
      </span>
      <span>
        <small className="block text-[9px] text-slate-500">{label}</small>
        <b className="block text-xs text-slate-800">{value}</b>
        <small className="block text-[9px] text-emerald-600">{detail}</small>
      </span>
    </div>
  </div>
);

function Toggle({ label, value, onChange }) {
  return (
    <div className="flex items-center justify-between gap-2">
      <span className="text-[10px] font-bold text-slate-700">{label}</span>
      <button
        type="button"
        aria-label={`Toggle ${label}`}
        aria-pressed={value}
        onClick={onChange}
        className={`relative h-5 w-10 rounded-full ${value ? 'bg-blue-600' : 'bg-slate-300'}`}
      >
        <span className={`absolute top-0.5 h-4 w-4 rounded-full bg-white shadow transition ${value ? 'left-5' : 'left-0.5'}`} />
      </button>
    </div>
  );
}

export default function BackupSettingsView() {
  const [backups, setBackups] = useState([]);
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [lastBackup, setLastBackup] = useState(null);
  const [totalSize, setTotalSize] = useState(0);
  const [backup, setBackup] = useState({ type: 'Full Backup', destination: 'Local Server (Default)', compress: true, encrypt: true });
  const [saved, setSaved] = useState(false);

  const selectClass = 'mt-1.5 h-8 w-full rounded-md border border-slate-200 bg-white px-2 text-[10px] text-slate-700 outline-none focus:border-blue-500';

  // Load backups on mount
  useEffect(() => {
    const loadBackups = async () => {
      try {
        setLoading(true);
        const response = await backupService.listBackups();
        setBackups(response.data || []);

        if (response.data && response.data.length > 0) {
          setLastBackup(response.data[0]);
          const size = response.data.reduce((sum, b) => sum + (b.size || 0), 0);
          setTotalSize(size);
        }
      } catch (err) {
        setError(err.message || 'Failed to load backups.');
      } finally {
        setLoading(false);
      }
    };

    loadBackups();
  }, []);

  const handleCreateBackup = async () => {
    try {
      setCreating(true);
      setError('');
      setSuccess('');

      await backupService.createBackup({
        backupType: 'MANUAL',
        compressed: backup.compress,
        encrypted: backup.encrypt,
        retentionDays: 30,
      });

      setSuccess('Backup created successfully!');
      setTimeout(() => setSuccess(''), 3000);

      // Reload backups
      const response = await backupService.listBackups();
      setBackups(response.data || []);
      if (response.data && response.data.length > 0) {
        setLastBackup(response.data[0]);
        const size = response.data.reduce((sum, b) => sum + (b.size || 0), 0);
        setTotalSize(size);
      }
    } catch (err) {
      setError(err.message || 'Failed to create backup.');
    } finally {
      setCreating(false);
    }
  };

  const handleDelete = async (backupId) => {
    if (!window.confirm('Are you sure you want to delete this backup?')) return;

    try {
      await backupService.deleteBackup(backupId);
      const response = await backupService.listBackups();
      setBackups(response.data || []);
      if (response.data && response.data.length > 0) {
        setLastBackup(response.data[0]);
      }
    } catch (err) {
      setError(err.message || 'Failed to delete backup.');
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

  const storageUsed = (totalSize / (500 * 1024 * 1024)) * 100; // Assume 500GB total
  const verifiedCount = backups.filter((b) => b.verificationStatus === 'VERIFIED').length;
  const restorableCount = backups.filter((b) => b.isRestorable).length;

  return (
    <div className="rounded-lg border border-slate-200 bg-white p-4 shadow-sm sm:p-6 lg:p-7">
      <div className="mb-5 flex items-end justify-between gap-3">
        <div>
          <h2 className="text-base font-extrabold text-slate-800">Backup Overview</h2>
          <p className="mt-1 text-xs text-slate-500">View status of your last backup and manage backup operations.</p>
        </div>
        {success && <span className="flex items-center gap-1 text-xs font-bold text-emerald-600"><Check className="h-4 w-4" />{success}</span>}
        {error && <span className="flex items-center gap-1 text-xs font-bold text-red-600"><AlertTriangle className="h-4 w-4" />{error}</span>}
      </div>

      {loading ? (
        <div className="flex justify-center py-8">
          <Loader className="h-6 w-6 animate-spin text-blue-600" />
        </div>
      ) : (
        <>
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            <Metric
              icon={Cloud}
              tone="bg-emerald-50 text-emerald-600"
              label="Last Backup"
              value={lastBackup ? formatDate(lastBackup.createdAt) : 'Never'}
              detail={lastBackup ? 'Successful' : 'No backups yet'}
            />
            <Metric
              icon={FileArchive}
              tone="bg-blue-50 text-blue-600"
              label="Backup Size"
              value={lastBackup ? formatSize(lastBackup.size) : '0 B'}
              detail={lastBackup?.compressed ? '(Compressed)' : ''}
            />
            <Metric
              icon={Database}
              tone="bg-purple-50 text-purple-600"
              label="Total Backups"
              value={backups.length}
              detail={`${verifiedCount} verified`}
            />
            <Metric
              icon={ShieldCheck}
              tone="bg-amber-50 text-amber-600"
              label="Status"
              value={restorableCount > 0 ? 'Protected' : 'Pending'}
              detail={`${restorableCount} restorable`}
            />
          </div>

          <section className="mt-4 rounded-lg border border-slate-200 p-4">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h3 className="text-xs font-extrabold text-slate-800">Create New Backup</h3>
                <p className="mt-1 text-[10px] text-slate-500">Create a manual backup of your system data.</p>
              </div>
              <button
                type="button"
                onClick={handleCreateBackup}
                disabled={creating}
                className="flex items-center gap-2 rounded-md bg-blue-600 px-3 py-2 text-[10px] font-bold text-white hover:bg-blue-700 disabled:opacity-50"
              >
                {creating && <Loader className="h-3.5 w-3.5 animate-spin" />}
                <Upload className="h-3.5 w-3.5" />
                {creating ? 'Creating...' : 'Create Backup Now'}
              </button>
            </div>

            <div className="mt-4 grid gap-4 lg:grid-cols-4">
              <label className="text-[10px] font-bold text-slate-700">
                Backup Type
                <select value={backup.type} className={selectClass}>
                  <option>Full Backup</option>
                  <option>Database Only</option>
                  <option>Files Only</option>
                </select>
                <small className="mt-1 block font-normal text-slate-500">Includes all system data.</small>
              </label>
              <label className="text-[10px] font-bold text-slate-700">
                Backup Destination
                <select value={backup.destination} className={selectClass}>
                  <option>Local Server (Default)</option>
                  <option>Cloud Storage</option>
                  <option>External Drive</option>
                </select>
                <small className="mt-1 block font-normal text-slate-500">Select where to store the backup.</small>
              </label>
              <div className="pt-1">
                <Toggle label="Compress Backup" value={backup.compress} onChange={() => setBackup((s) => ({ ...s, compress: !s.compress }))} />
                <small className="mt-1 block text-[9px] text-slate-500">Reduce backup file size.</small>
              </div>
              <div className="pt-1">
                <Toggle label="Encrypt Backup" value={backup.encrypt} onChange={() => setBackup((s) => ({ ...s, encrypt: !s.encrypt }))} />
                <small className="mt-1 block text-[9px] text-slate-500">Password protect backup file.</small>
              </div>
            </div>
          </section>

          <div className="mt-4 grid gap-4 xl:grid-cols-[minmax(0,1.55fr)_minmax(230px,.8fr)]">
            <section className="overflow-hidden rounded-lg border border-slate-200 p-4">
              <h3 className="text-xs font-extrabold text-slate-800">Recent Backup History</h3>
              <p className="mt-1 text-[10px] text-slate-500">List of recently created backups.</p>
              <div className="mt-3 overflow-x-auto">
                <table className="w-full min-w-[620px] text-left text-[9px]">
                  <thead>
                    <tr className="border-b text-slate-500">
                      {['#', 'Backup Name', 'Type', 'Size', 'Location', 'Created On', 'Status', 'Actions'].map((heading) => (
                        <th key={heading} className="px-2 py-2">{heading}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {backups.map((row, index) => (
                      <tr key={row._id} className="border-b border-slate-100">
                        <td className="px-2 py-2">{index + 1}</td>
                        <td className="px-2 py-2 whitespace-nowrap font-semibold text-slate-700 max-w-[100px] truncate">{row.backupName}</td>
                        <td className="px-2 py-2 whitespace-nowrap">{row.backupType}</td>
                        <td className="px-2 py-2 whitespace-nowrap">{formatSize(row.size)}</td>
                        <td className="px-2 py-2 whitespace-nowrap">Local Server</td>
                        <td className="px-2 py-2 whitespace-nowrap">{formatDate(row.createdAt)}</td>
                        <td className="px-2 py-2">
                          <span className="flex items-center gap-1 rounded bg-emerald-50 px-1.5 py-1 text-emerald-700 w-fit">
                            <CheckCircle2 className="h-3 w-3" />
                            {row.verificationStatus === 'VERIFIED' ? 'Verified' : 'Pending'}
                          </span>
                        </td>
                        <td className="px-2 py-2">
                          <button
                            type="button"
                            aria-label="Delete backup"
                            onClick={() => handleDelete(row._id)}
                            className="mr-2 text-slate-600 hover:text-red-600"
                          >
                            <MoreVertical className="h-3.5 w-3.5" />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>

            <section className="rounded-lg border border-slate-200 p-4">
              <h3 className="text-xs font-extrabold text-slate-800">Backup Storage</h3>
              <p className="mt-1 text-[10px] text-slate-500">Monitor your backup storage usage.</p>
              <div className="mt-4 flex items-center justify-center">
                <div className="flex h-28 w-28 items-center justify-center rounded-full border-[11px] border-slate-200 border-t-blue-600 border-r-blue-600">
                  <b className="text-lg text-blue-600">{Math.min(storageUsed, 100).toFixed(0)}%</b>
                </div>
              </div>
              <p className="text-center text-[9px] text-slate-500 mt-3">
                {formatSize(totalSize)} of 500 GB used
              </p>
            </section>
          </div>
        </>
      )}

      <div className="mt-4 flex justify-end gap-3">
        <button type="button" className="flex items-center gap-2 rounded-md border border-slate-200 px-4 py-2.5 text-xs font-bold text-slate-600 hover:bg-slate-50">
          <RefreshCw className="h-3.5 w-3.5" />
          Restore Data
        </button>
        <button type="button" onClick={() => setSaved(true)} className="flex items-center gap-2 rounded-md bg-blue-600 px-4 py-2.5 text-xs font-bold text-white hover:bg-blue-700">
          <Save className="h-4 w-4" />
          Save Changes
        </button>
      </div>
    </div>
  );
}
