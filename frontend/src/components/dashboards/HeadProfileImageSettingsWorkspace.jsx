import { useState } from 'react';
import {
  Camera,
  CheckCircle2,
  KeyRound,
  Save,
  ShieldCheck,
  UserRound,
} from 'lucide-react';
import api from '../../services/api';

function getInitials(name) {
  const trimmed = (name || '').trim();
  if (!trimmed) return 'HD';

  return trimmed
    .split(/\s+/)
    .map((part) => part[0])
    .slice(0, 2)
    .join('')
    .toUpperCase();
}

export default function HeadProfileImageSettingsWorkspace({ user, department, onUserRefresh }) {
  const [profile, setProfile] = useState({
    name: user?.name || '',
    email: user?.email || '',
  });
  const [avatar, setAvatar] = useState(() => {
    try {
      return localStorage.getItem('headProfileAvatar') || '';
    } catch {
      return '';
    }
  });
  const [passwords, setPasswords] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  });
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState('');

  const initials = getInitials(profile.name || user?.name || 'Head');

  const updateAvatar = (event) => {
    const file = event.target.files?.[0];

    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setError('Please select an image file.');
      setNotice('');
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      setError('Profile images must be 2 MB or smaller.');
      setNotice('');
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      const image = String(reader.result);
      setAvatar(image);
      try {
        localStorage.setItem('headProfileAvatar', image);
      } catch {
        // Ignore storage failures in restricted environments.
      }
      setError('');
      setNotice('Profile image updated on this device.');
    };
    reader.readAsDataURL(file);
  };

  const saveProfile = async (event) => {
    event.preventDefault();
    setSaving('profile');
    setNotice('');
    setError('');

    try {
      const response = await api.patch('/auth/me', profile);
      if (onUserRefresh) {
        onUserRefresh(response.data.data);
      }
      setNotice('Profile information updated successfully.');
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Profile information could not be updated.');
    } finally {
      setSaving('');
    }
  };

  const changePassword = async (event) => {
    event.preventDefault();
    setNotice('');
    setError('');

    if (passwords.newPassword !== passwords.confirmPassword) {
      setError('New password and confirmation do not match.');
      return;
    }

    setSaving('password');

    try {
      await api.patch('/auth/change-password', {
        currentPassword: passwords.currentPassword,
        newPassword: passwords.newPassword,
      });
      setPasswords({ currentPassword: '', newPassword: '', confirmPassword: '' });
      setNotice('Password changed successfully.');
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Password could not be changed.');
    } finally {
      setSaving('');
    }
  };

  const profileSummaryItems = [
    { label: 'Role', value: 'Head Approver' },
    { label: 'Department', value: department || 'Not assigned' },
    { label: 'Workspace', value: 'Approval Center' },
  ];

  return (
    <div className="min-h-[calc(100vh-72px)] bg-[#f5f3ff] px-4 py-6 lg:px-8">
      <div className="mx-auto max-w-[1200px] space-y-5">
        <div className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-violet-700">
              Head account workspace
            </p>
            <h2 className="mt-1 text-2xl font-extrabold text-[#2b2050]">
              Profile & Security
            </h2>
            <p className="mt-1 text-xs text-slate-500">
              Manage your profile image, identity, and account security in one place.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-[10px] font-bold uppercase tracking-[0.12em] text-emerald-700">
              Active account
            </span>
            <span className="rounded-full border border-violet-200 bg-violet-100 px-3 py-1.5 text-[10px] font-bold uppercase tracking-[0.12em] text-violet-700">
              {department || 'Unassigned department'}
            </span>
          </div>
        </div>

        {(notice || error) && (
          <p
            role="status"
            className={`rounded-2xl border px-4 py-3 text-xs font-semibold ${
              error
                ? 'border-red-200 bg-red-50 text-red-700'
                : 'border-emerald-200 bg-emerald-50 text-emerald-700'
            }`}
          >
            {error || notice}
          </p>
        )}

        <section className="grid gap-5 xl:grid-cols-[1.1fr_0.9fr]">
          <form onSubmit={saveProfile} className="rounded-[30px] border border-slate-200 bg-white p-5 shadow-[0_18px_45px_rgba(90,65,160,0.10)] md:p-6">
            <div className="flex flex-col gap-5 border-b border-slate-100 pb-5 md:flex-row md:items-center">
              <div className="relative">
                <div className="flex h-24 w-24 items-center justify-center overflow-hidden rounded-full bg-gradient-to-br from-violet-500 to-indigo-600 text-2xl font-black text-white ring-8 ring-violet-50 shadow-lg shadow-violet-200/60 md:h-28 md:w-28">
                  {avatar ? (
                    <img src={avatar} alt="Profile" className="h-full w-full object-cover" />
                  ) : (
                    <span>{initials}</span>
                  )}
                </div>

                <label className="absolute -bottom-1 -right-1 inline-flex cursor-pointer items-center justify-center rounded-full border border-violet-200 bg-white p-2 text-violet-700 shadow-md hover:bg-violet-50">
                  <Camera className="h-4 w-4" />
                  <input type="file" accept="image/png,image/jpeg,image/webp" onChange={updateAvatar} className="sr-only" />
                </label>
              </div>

              <div className="flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded-full bg-violet-100 px-2 py-1 text-[10px] font-bold uppercase tracking-[0.12em] text-violet-700">
                    Profile
                  </span>
                  <span className="rounded-full bg-slate-100 px-2 py-1 text-[10px] font-bold uppercase tracking-[0.12em] text-slate-600">
                    {department || 'Department pending'}
                  </span>
                </div>

                <h3 className="mt-3 text-xl font-extrabold text-[#2b2050]">
                  {profile.name || 'Head Approver'}
                </h3>
                <p className="mt-1 text-xs text-slate-500">
                  Update your personal details and upload a professional profile image.
                </p>

                <label className="mt-4 inline-flex cursor-pointer items-center gap-2 rounded-xl border border-violet-200 bg-violet-50 px-3 py-2 text-[10px] font-bold text-violet-700 transition hover:bg-violet-100">
                  <Camera className="h-3.5 w-3.5" />
                  Upload profile image
                  <input type="file" accept="image/png,image/jpeg,image/webp" onChange={updateAvatar} className="sr-only" />
                </label>
              </div>
            </div>

            <div className="mt-5 grid gap-4 sm:grid-cols-2">
              <label className="block text-[10px] font-bold uppercase tracking-[0.12em] text-slate-600">
                Full name
                <input
                  required
                  minLength="2"
                  value={profile.name}
                  onChange={(event) =>
                    setProfile((current) => ({ ...current, name: event.target.value }))
                  }
                  className="mt-2 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm font-medium text-slate-800 outline-none transition focus:border-violet-400 focus:bg-white focus:ring-2 focus:ring-violet-100"
                  placeholder="Enter full name"
                />
              </label>

              <label className="block text-[10px] font-bold uppercase tracking-[0.12em] text-slate-600">
                Email address
                <input
                  required
                  type="email"
                  value={profile.email}
                  onChange={(event) =>
                    setProfile((current) => ({ ...current, email: event.target.value }))
                  }
                  className="mt-2 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm font-medium text-slate-800 outline-none transition focus:border-violet-400 focus:bg-white focus:ring-2 focus:ring-violet-100"
                  placeholder="Enter email"
                />
              </label>
            </div>

            <div className="mt-5 flex flex-wrap gap-3">
              <button
                type="submit"
                disabled={saving === 'profile'}
                className="inline-flex items-center gap-2 rounded-xl bg-[#2b2050] px-4 py-2.5 text-[11px] font-bold text-white shadow-md transition hover:bg-violet-700 disabled:cursor-not-allowed disabled:opacity-70"
              >
                <Save className="h-4 w-4" />
                {saving === 'profile' ? 'Saving profile...' : 'Save profile'}
              </button>
            </div>
          </form>

          <aside className="space-y-5">
            <div className="rounded-[30px] border border-violet-200 bg-gradient-to-br from-[#2b2050] via-[#38266d] to-[#1d4f9f] p-5 text-white shadow-[0_18px_45px_rgba(90,65,160,0.10)]">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-violet-200">
                    Account overview
                  </p>
                  <h3 className="mt-2 text-lg font-extrabold">
                    Secure workspace
                  </h3>
                </div>
                <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-white/10 ring-1 ring-white/20">
                  <ShieldCheck className="h-5 w-5 text-emerald-300" />
                </div>
              </div>

              <div className="mt-5 grid gap-3">
                {profileSummaryItems.map((item) => (
                  <div
                    key={item.label}
                    className="flex items-center justify-between rounded-2xl border border-white/10 bg-white/5 px-3 py-2.5"
                  >
                    <span className="text-[10px] font-bold uppercase tracking-[0.12em] text-violet-100">
                      {item.label}
                    </span>
                    <span className="text-xs font-semibold text-white">{item.value}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="rounded-[30px] border border-slate-200 bg-white p-5 shadow-[0_18px_45px_rgba(90,65,160,0.08)]">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-violet-100 text-violet-700">
                  <KeyRound className="h-4 w-4" />
                </div>
                <div>
                  <h3 className="text-base font-extrabold text-[#2b2050]">Security</h3>
                  <p className="text-[10px] text-slate-500">Update your password securely.</p>
                </div>
              </div>

              <form onSubmit={changePassword} className="mt-5 space-y-3">
                <label className="block text-[10px] font-bold uppercase tracking-[0.12em] text-slate-600">
                  Current password
                  <input
                    required
                    type="password"
                    value={passwords.currentPassword}
                    onChange={(event) =>
                      setPasswords((current) => ({ ...current, currentPassword: event.target.value }))
                    }
                    className="mt-2 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm font-medium text-slate-800 outline-none transition focus:border-violet-400 focus:bg-white focus:ring-2 focus:ring-violet-100"
                    placeholder="Current password"
                  />
                </label>

                <label className="block text-[10px] font-bold uppercase tracking-[0.12em] text-slate-600">
                  New password
                  <input
                    required
                    type="password"
                    value={passwords.newPassword}
                    onChange={(event) =>
                      setPasswords((current) => ({ ...current, newPassword: event.target.value }))
                    }
                    className="mt-2 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm font-medium text-slate-800 outline-none transition focus:border-violet-400 focus:bg-white focus:ring-2 focus:ring-violet-100"
                    placeholder="New password"
                  />
                </label>

                <label className="block text-[10px] font-bold uppercase tracking-[0.12em] text-slate-600">
                  Confirm password
                  <input
                    required
                    type="password"
                    value={passwords.confirmPassword}
                    onChange={(event) =>
                      setPasswords((current) => ({ ...current, confirmPassword: event.target.value }))
                    }
                    className="mt-2 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm font-medium text-slate-800 outline-none transition focus:border-violet-400 focus:bg-white focus:ring-2 focus:ring-violet-100"
                    placeholder="Confirm new password"
                  />
                </label>

                <button
                  type="submit"
                  disabled={saving === 'password'}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-[11px] font-bold text-white shadow-md transition hover:bg-emerald-500 disabled:cursor-not-allowed disabled:opacity-70"
                >
                  <CheckCircle2 className="h-4 w-4" />
                  {saving === 'password' ? 'Updating password...' : 'Change password'}
                </button>
              </form>
            </div>

            <div className="rounded-[30px] border border-slate-200 bg-white p-5 shadow-[0_18px_45px_rgba(90,65,160,0.08)]">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-100 text-blue-700">
                  <UserRound className="h-4 w-4" />
                </div>
                <div>
                  <h3 className="text-base font-extrabold text-[#2b2050]">Quick tips</h3>
                </div>
              </div>

              <ul className="mt-4 space-y-3 text-xs text-slate-600">
                <li className="flex items-start gap-2">
                  <span className="mt-0.5 inline-block h-2 w-2 rounded-full bg-violet-500" />
                  Use a clear profile image so your approvals are easy to recognize.
                </li>
                <li className="flex items-start gap-2">
                  <span className="mt-0.5 inline-block h-2 w-2 rounded-full bg-violet-500" />
                  Keep your email updated so all account notifications reach the right inbox.
                </li>
                <li className="flex items-start gap-2">
                  <span className="mt-0.5 inline-block h-2 w-2 rounded-full bg-violet-500" />
                  Use a strong password and update it regularly for better security.
                </li>
              </ul>
            </div>
          </aside>
        </section>
      </div>
    </div>
  );
}
