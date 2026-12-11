import { useState } from 'react';
import { Eye, EyeOff, KeyRound, X } from 'lucide-react';
import authService from '../services/authService';

const initialPasswords = { currentPassword: '', newPassword: '', confirmPassword: '' };

export default function PasswordChangeModal({ onClose, onSuccess }) {
  const [passwords, setPasswords] = useState(initialPasswords);
  const [show, setShow] = useState({ currentPassword: false, newPassword: false, confirmPassword: false });
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const update = (field, value) => {
    setError('');
    setPasswords((current) => ({ ...current, [field]: value }));
  };

  const submit = async (event) => {
    event.preventDefault();
    if (passwords.newPassword.length < 8) {
      setError('Use a new password with at least 8 characters.');
      return;
    }
    if (passwords.newPassword !== passwords.confirmPassword) {
      setError('New password and confirmation do not match.');
      return;
    }
    setSaving(true);
    setError('');
    try {
      await authService.changePassword(passwords.currentPassword, passwords.newPassword);
      onSuccess('Password changed successfully.');
      onClose();
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Password could not be changed.');
    } finally {
      setSaving(false);
    }
  };

  const toggleVisibility = (field) => setShow((current) => ({ ...current, [field]: !current[field] }));
  const fields = [
    ['currentPassword', 'Current password'],
    ['newPassword', 'New password'],
    ['confirmPassword', 'Confirm new password'],
  ];

  return <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/40 p-4" role="presentation" onMouseDown={onClose}>
    <form onSubmit={submit} onMouseDown={(event) => event.stopPropagation()} className="w-full max-w-md rounded-xl bg-white p-6 shadow-2xl" role="dialog" aria-modal="true" aria-labelledby="change-password-title">
      <div className="flex items-start justify-between border-b border-slate-100 pb-4">
        <div className="flex items-center gap-3"><div className="flex h-9 w-9 items-center justify-center rounded-lg bg-emerald-50 text-emerald-700"><KeyRound className="h-4 w-4" /></div><div><h2 id="change-password-title" className="text-sm font-extrabold text-slate-800">Change password</h2><p className="mt-0.5 text-[10px] text-slate-500">Verify your current password to continue.</p></div></div>
        <button type="button" onClick={onClose} className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700" aria-label="Close"><X className="h-4 w-4" /></button>
      </div>
      {error && <p role="alert" className="mt-4 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-[11px] font-semibold text-red-700">{error}</p>}
      <div className="mt-5 space-y-4">
        {fields.map(([field, label]) => <label key={field} className="block text-[10px] font-bold text-slate-600">{label}<span className="relative mt-1.5 block"><input required minLength={field !== 'currentPassword' ? 8 : undefined} type={show[field] ? 'text' : 'password'} value={passwords[field]} onChange={(event) => update(field, event.target.value)} className="w-full rounded-lg border border-slate-200 px-3 py-2.5 pr-10 text-xs outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100" /><button type="button" onClick={() => toggleVisibility(field)} className="absolute inset-y-0 right-0 px-3 text-slate-400" aria-label={show[field] ? 'Hide password' : 'Show password'}>{show[field] ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}</button></span></label>)}
      </div>
      <div className="mt-6 flex justify-end gap-2"><button type="button" onClick={onClose} className="rounded-lg border border-slate-200 px-4 py-2 text-xs font-bold text-slate-600">Cancel</button><button type="submit" disabled={saving} className="rounded-lg bg-emerald-600 px-4 py-2 text-xs font-bold text-white disabled:cursor-not-allowed disabled:opacity-60">{saving ? 'Updating...' : 'Update password'}</button></div>
    </form>
  </div>;
}
