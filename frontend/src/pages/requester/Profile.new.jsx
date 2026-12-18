import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  CalendarDays,
  Camera,
  Check,
  CheckCircle2,
  FileText,
  Mail,
  MapPin,
  Phone,
  RotateCcw,
  Save,
  ShieldCheck,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import { useLanguage } from '../../hooks/useLanguage';
import useNotifications from '../../hooks/useNotifications';
import api from '../../services/api';
import authService from '../../services/authService';
import { getMyRequests } from '../../services/requestService';
import RequesterSidebar from '../../components/layout/RequesterSidebar';
import RequesterPageFooter from '../../components/layout/RequesterPageFooter';
import RequesterWorkspaceHeader from '../../components/layout/RequesterWorkspaceHeader';
import { normalizeEthiopianPhone, validateEthiopianPhone } from '../../../../shared/ethiopianPhone.js';

const tabs = ['Personal Information', 'Work Information', 'Preferences', 'Security'];

const initialForm = {
  fullName: '',
  username: '',
  email: '',
  alternateEmail: '',
  phone: '',
  birthDate: '',
  gender: '',
  language: 'English',
  employeeId: '',
  department: '',
  role: 'Requester',
  workLocation: '',
  memberSince: '',
  notificationEmail: true,
  desktopAlerts: true,
  weeklyDigest: true,
  profileVisible: true,
};

const fieldClass =
  'mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-xs text-slate-700 outline-none transition focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100';

const pendingStatuses = new Set([
  'pending_clerk_verification',
  'pending_head_approval',
  'submitted',
  'returned_for_correction',
  'Pending Head Approval',
  'Pending Property Admin Authorization',
  'Pending Clerk Printing',
  'Pending Storekeeper Processing',
]);

function toDateInput(value) {
  if (!value) return '';
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? '' : date.toISOString().slice(0, 10);
}

function toMemberSince(value) {
  if (!value) return '';
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? ''
    : new Intl.DateTimeFormat('en', { day: 'numeric', month: 'long', year: 'numeric' }).format(date);
}

function profileFormFromUser(profile) {
  const details = profile.requesterProfile || {};
  const preferences = profile.notificationPreferences || {};

  return {
    ...initialForm,
    fullName: profile.name || '',
    username: details.username || '',
    email: profile.email || '',
    alternateEmail: details.alternateEmail || '',
    phone: profile.phone || '',
    birthDate: toDateInput(details.birthDate),
    gender: details.gender || '',
    language: details.language || 'English',
    employeeId: profile.employeeId || '',
    department: profile.department || '',
    role: profile.role || 'Requester',
    workLocation: profile.campus || '',
    memberSince: toMemberSince(profile.createdAt),
    notificationEmail: preferences.email ?? false,
    desktopAlerts: preferences.inApp ?? true,
    weeklyDigest: preferences.weeklyDigest ?? true,
    profileVisible: preferences.profileVisible ?? true,
  };
}

function ActivityStat({ title, value, subtitle, icon: Icon, tone }) {
  return (
    <div className={`flex items-start gap-3 rounded-xl p-3 ${tone}`}>
      <Icon className="h-4 w-4 shrink-0" />
      <div>
        <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-slate-500">{title}</p>
        <p className="mt-1 text-xl font-black text-slate-900">{value}</p>
        <p className="text-[10px] text-slate-500">{subtitle}</p>
      </div>
    </div>
  );
}

export default function ProfilePage() {
  const navigate = useNavigate();
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const { user, login } = useAuth();
  const { setLanguage } = useLanguage();
  const { unreadCount, loading: notificationsLoading } = useNotifications({ limit: 1 });
  const [tab, setTab] = useState('Personal Information');
  const [notice, setNoticeState] = useState('');
  const [saved, setSaved] = useState(false);
  const [saving, setSaving] = useState(false);
  const [passwordSaving, setPasswordSaving] = useState(false);
  const [passwordNotice, setPasswordNotice] = useState('');
  const [passwordForm, setPasswordForm] = useState({ currentPassword: '', newPassword: '', confirmPassword: '' });
  const [profilePhoto, setProfilePhoto] = useState(() => user?.profilePhoto || '');
  const [activityRequests, setActivityRequests] = useState([]);
  const [activityLoading, setActivityLoading] = useState(true);
  const [activityError, setActivityError] = useState('');
  const [form, setForm] = useState(() => profileFormFromUser(user || {}));

  const setNotice = (message) => {
    if (message === 'Password change flow is ready for secure account verification.') {
      setTab('Security');
      setPasswordNotice('Enter your current password to update your account password.');
      return;
    }
    if (message === 'You have 2 workflow notifications.') {
      navigate('/notifications');
      return;
    }
    setNoticeState(message);
  };

  const updatePassword = (field, value) => {
    setPasswordNotice('');
    setPasswordForm((current) => ({ ...current, [field]: value }));
  };

  const changePassword = async (event) => {
    event.preventDefault();
    if (passwordForm.newPassword.length < 8) {
      setPasswordNotice('Your new password must be at least 8 characters long.');
      return;
    }
    if (passwordForm.newPassword !== passwordForm.confirmPassword) {
      setPasswordNotice('The new password and confirmation do not match.');
      return;
    }

    setPasswordSaving(true);
    setPasswordNotice('');
    try {
      const response = await authService.changePassword(passwordForm.currentPassword, passwordForm.newPassword);
      login(response.data.user, response.data.token);
      setPasswordForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
      setPasswordNotice(response.data?.message || 'Password changed successfully.');
    } catch (error) {
      setPasswordNotice(error.response?.data?.message || 'Password could not be changed.');
    } finally {
      setPasswordSaving(false);
    }
  };

  const update = (field, value) => {
    setSaved(false);
    setForm((current) => ({ ...current, [field]: value }));
  };

  const updateProfilePhoto = (event) => {
    const input = event.currentTarget;
    const file = event.target.files?.[0];
    if (!file) return;

    if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type)) {
      setNoticeState('Choose a PNG, JPEG, or WebP profile image.');
      input.value = '';
      return;
    }

    if (file.size > 512 * 1024) {
      setNoticeState('Profile photos must be 512 KB or smaller.');
      input.value = '';
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      const photo = String(reader.result);
      setProfilePhoto(photo);
      localStorage.setItem('bdu-profile-photo', photo);
      window.dispatchEvent(new Event('bdu:profile-photo-updated'));
      setNoticeState('Photo selected. Save changes to sync it to your account.');
    };
    reader.onerror = () => {
      setNoticeState('The selected image could not be read. Please choose another file.');
      input.value = '';
    };
    reader.readAsDataURL(file);
  };

  const removeProfilePhoto = () => {
    setProfilePhoto('');
    localStorage.removeItem('bdu-profile-photo');
    window.dispatchEvent(new Event('bdu:profile-photo-updated'));
    setNoticeState('Photo removed. Save changes to update your account.');
  };

  const loadProfile = useCallback(async () => {
    try {
      const { data } = await api.get('/auth/me');
      if (!data?.data) return;

      const nextForm = profileFormFromUser(data.data);
      login(data.data);
      setForm(nextForm);
      setProfilePhoto(data.data.profilePhoto || '');
      if (data.data.profilePhoto) localStorage.setItem('bdu-profile-photo', data.data.profilePhoto);
      else localStorage.removeItem('bdu-profile-photo');
      window.dispatchEvent(new Event('bdu:profile-photo-updated'));
      setLanguage(nextForm.language === 'Amharic' ? 'am' : 'en');
    } catch {
      setNoticeState('Unable to load your latest profile details.');
    }
  }, [login, setLanguage]);

  const loadActivity = useCallback(async () => {
    setActivityLoading(true);
    setActivityError('');
    try {
      const response = await getMyRequests();
      setActivityRequests(Array.isArray(response.data?.data) ? response.data.data : []);
    } catch (error) {
      setActivityError(error.response?.data?.message || 'Account activity could not be loaded.');
    } finally {
      setActivityLoading(false);
    }
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void loadProfile();
    }, 0);
    return () => window.clearTimeout(timer);
  }, [loadProfile]);

  useEffect(() => {
    if (location.hash === '#preferences') setTab('Preferences');
  }, [location.hash]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void loadActivity();
    }, 0);
    const interval = window.setInterval(() => {
      void loadActivity();
    }, 60000);
    return () => {
      window.clearTimeout(timer);
      window.clearInterval(interval);
    };
  }, [loadActivity]);

  const save = async () => {
    if (saving) return;
    const phoneError = validateEthiopianPhone(form.phone, { required: true });
    if (phoneError) {
      setNotice(phoneError);
      return;
    }

    setSaving(true);
    setSaved(false);
    setNotice('');

    try {
      const payload = {
        name: form.fullName,
        email: form.email,
        phone: normalizeEthiopianPhone(form.phone),
        campus: form.workLocation.trim(),
        profilePhoto,
        requesterProfile: {
          username: form.username.trim(),
          alternateEmail: form.alternateEmail.trim(),
          birthDate: form.birthDate || null,
          gender: form.gender,
          language: form.language,
        },
        notificationPreferences: {
          email: form.notificationEmail,
          inApp: form.desktopAlerts,
          weeklyDigest: form.weeklyDigest,
          profileVisible: form.profileVisible,
        },
      };

      const { data } = await api.patch('/auth/me', payload);
      const nextForm = profileFormFromUser(data.data);

      login(data.data);
      setForm(nextForm);
      setProfilePhoto(data.data.profilePhoto || '');
      if (data.data.profilePhoto) localStorage.setItem('bdu-profile-photo', data.data.profilePhoto);
      else localStorage.removeItem('bdu-profile-photo');
      window.dispatchEvent(new Event('bdu:profile-photo-updated'));
      setLanguage(nextForm.language === 'Amharic' ? 'am' : 'en');
      setSaved(true);
      setNotice('Profile changes saved successfully.');
    } catch (error) {
      setNotice(error.response?.data?.message || 'Profile information could not be updated.');
    } finally {
      setSaving(false);
    }
  };

  const reset = () => {
    void loadProfile();
    setSaved(false);
    setNotice('Profile changes reset from your saved account details.');
  };

  const selectNav = (label) => {
    if (label === 'Dashboard') navigate('/dashboard');
    if (label === 'New Request') navigate('/requests/create');
    if (label === 'My Requests') navigate('/requests/my-requests');
    if (label === 'Request Tracking') navigate('/dashboard?section=request-tracking');
    if (label === 'Material Returns') navigate('/dashboard?section=material-returns');
    if (label === 'Fixed Asset Returns') navigate('/dashboard?section=fixed-asset-returns');
    if (label === 'Loss Reports') navigate('/dashboard?section=loss-reports');
    if (label === 'My Approvals') navigate('/requests/my-approvals');
    if (label === 'Items Catalog') navigate('/items/catalog');
    if (label === 'Notifications') navigate('/notifications');
    if (label === 'Profile') window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const initials = (form.fullName || 'A').split(' ').slice(0, 2).map((part) => part[0]).join('').toUpperCase();

  const summaryCards = useMemo(() => {
    const pending = activityRequests.filter((request) => pendingStatuses.has(request.status)).length;
    const loading = activityLoading || notificationsLoading;
    return [
      { title: 'Requests', value: loading ? '—' : activityRequests.length, subtitle: 'All time', icon: FileText, tone: 'bg-emerald-50 text-emerald-700' },
      { title: 'Approvals', value: loading ? '—' : pending, subtitle: 'Awaiting review', icon: CheckCircle2, tone: 'bg-sky-50 text-sky-700' },
      { title: 'Alerts', value: loading ? '—' : unreadCount, subtitle: 'Unread notifications', icon: AlertTriangle, tone: 'bg-amber-50 text-amber-700' },
    ];
  }, [activityRequests, activityLoading, notificationsLoading, unreadCount]);

  return (
    <div className="flex min-h-screen bg-[#f8fbfa] text-slate-800">
      <RequesterSidebar activeLabel="" onNavigate={selectNav} collapsed={sidebarCollapsed} />

      <main className="min-w-0 flex-1">
        <RequesterWorkspaceHeader
          title="Profile"
          activeLabel="Profile"
          description="Manage your personal information and account settings."
          onNavigate={selectNav}
          onToggleSidebar={() => setSidebarCollapsed((collapsed) => !collapsed)}
        />

        <div className="mx-auto max-w-[1500px] space-y-5 p-5 lg:p-8">
          <div className="flex flex-col gap-2 md:flex-row md:items-end md:justify-between">
            <div>
              <h2 className="text-lg font-extrabold text-slate-900">Profile</h2>
              <p className="mt-1 text-sm text-slate-500">View and manage your personal information and account settings.</p>
            </div>

            <div className="flex items-center gap-2">
              <div className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-[10px] font-bold text-slate-600">
                {form.department || 'Department not assigned'}
              </div>
            </div>
          </div>

          {notice && (
            <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-xs font-semibold text-emerald-800">
              {notice}
            </div>
          )}

          <div className="grid gap-5 xl:grid-cols-[240px_minmax(0,1fr)]">
            <aside className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
              <div className="flex flex-col items-center border-b border-slate-100 pb-5 text-center">
                <div className="relative flex h-24 w-24 items-center justify-center overflow-hidden rounded-full bg-emerald-100 text-2xl font-black text-emerald-700 shadow-inner">
                  {profilePhoto ? (
                    <img src={profilePhoto} alt="Profile preview" className="h-full w-full object-cover" />
                  ) : (
                    <span>{initials}</span>
                  )}
                </div>

                <button
                  type="button"
                  className="mt-3 inline-flex items-center gap-2 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-[10px] font-bold text-emerald-700"
                  onClick={() => document.getElementById('profile-photo-input')?.click()}
                >
                  <Camera className="h-3.5 w-3.5" />
                  Upload photo
                </button>

                <input id="profile-photo-input" type="file" accept="image/png,image/jpeg,image/webp" className="hidden" onChange={updateProfilePhoto} />

                <div className="mt-4">
                  <p className="text-lg font-black text-slate-900">{form.fullName || 'Authenticated user'}</p>
                  <p className="text-[11px] text-slate-500">{form.role || 'Requester'}</p>
                </div>
                <span className={`mt-3 rounded-full px-3 py-1 text-[10px] font-bold ${user?.isActive && (user?.status || 'active') === 'active' ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-800'}`}>
                  Account {user?.status || (user?.isActive ? 'active' : 'inactive')}
                </span>
              </div>

              <div className="mt-5 space-y-3 text-sm">
                <div className="flex items-center gap-3 rounded-xl bg-slate-50 p-3">
                  <Mail className="h-4 w-4 text-slate-500" />
                  <div className="min-w-0">
                    <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-slate-500">Email</p>
                    <p className="truncate text-xs text-slate-700">{form.email || 'Not available'}</p>
                  </div>
                </div>

                <div className="flex items-center gap-3 rounded-xl bg-slate-50 p-3">
                  <Phone className="h-4 w-4 text-slate-500" />
                  <div className="min-w-0">
                    <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-slate-500">Phone</p>
                    <p className="truncate text-xs text-slate-700">{form.phone || 'Not provided'}</p>
                  </div>
                </div>

                <div className="flex items-center gap-3 rounded-xl bg-slate-50 p-3">
                  <MapPin className="h-4 w-4 text-slate-500" />
                  <div className="min-w-0">
                    <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-slate-500">Location</p>
                    <p className="truncate text-xs text-slate-700">{form.workLocation || 'Not assigned'}</p>
                  </div>
                </div>

                <div className="flex items-center gap-3 rounded-xl bg-slate-50 p-3">
                  <CalendarDays className="h-4 w-4 text-slate-500" />
                  <div className="min-w-0">
                    <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-slate-500">Member since</p>
                    <p className="truncate text-xs text-slate-700">{form.memberSince || 'Not available'}</p>
                  </div>
                </div>
              </div>

              <div className="mt-5 flex gap-2">
                <button
                  type="button"
                  onClick={() => document.getElementById('profile-photo-input')?.click()}
                  className="flex-1 rounded-lg border border-slate-200 bg-white px-3 py-2 text-[10px] font-bold text-slate-700"
                >
                  Change photo
                </button>
                <button
                  type="button"
                  onClick={removeProfilePhoto}
                  className="flex-1 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-[10px] font-bold text-rose-700"
                >
                  Remove
                </button>
              </div>
            </aside>

            <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
              <div className="flex gap-6 overflow-x-auto border-b border-slate-100 pb-3 text-xs font-bold">
                {tabs.map((item) => (
                  <button
                    key={item}
                    type="button"
                    onClick={() => setTab(item)}
                    className={`whitespace-nowrap border-b-2 pb-3 ${
                      tab === item ? 'border-emerald-600 text-emerald-700' : 'border-transparent text-slate-500 hover:text-slate-700'
                    }`}
                  >
                    {item}
                  </button>
                ))}
              </div>

              <div className="mt-5 space-y-5">
                {tab === 'Personal Information' && (
                  <div className="space-y-5">
                    <div className="grid gap-4 lg:grid-cols-2">
                      <div>
                        <label className="text-[11px] font-bold uppercase tracking-[0.12em] text-slate-500">Full Name *</label>
                        <input value={form.fullName} onChange={(event) => update('fullName', event.target.value)} className={fieldClass} />
                      </div>

                      <div>
                        <label className="text-[11px] font-bold uppercase tracking-[0.12em] text-slate-500">Username</label>
                        <input value={form.username} onChange={(event) => update('username', event.target.value)} className={fieldClass} />
                      </div>

                      <div>
                        <label className="text-[11px] font-bold uppercase tracking-[0.12em] text-slate-500">Email Address *</label>
                        <input type="email" value={form.email} onChange={(event) => update('email', event.target.value)} className={fieldClass} />
                      </div>

                      <div>
                        <label className="text-[11px] font-bold uppercase tracking-[0.12em] text-slate-500">Alternate Email</label>
                        <input type="email" value={form.alternateEmail} onChange={(event) => update('alternateEmail', event.target.value)} className={fieldClass} />
                      </div>

                      <div>
                        <label className="text-[11px] font-bold uppercase tracking-[0.12em] text-slate-500">Phone Number *</label>
                        <input type="tel" value={form.phone} onChange={(event) => update('phone', event.target.value)} className={fieldClass} />
                      </div>

                      <div>
                        <label className="text-[11px] font-bold uppercase tracking-[0.12em] text-slate-500">Date of Birth</label>
                        <input type="date" value={form.birthDate} onChange={(event) => update('birthDate', event.target.value)} className={fieldClass} />
                      </div>

                      <div>
                        <label className="text-[11px] font-bold uppercase tracking-[0.12em] text-slate-500">Gender</label>
                        <select value={form.gender} onChange={(event) => update('gender', event.target.value)} className={fieldClass}>
                          <option value="">Select</option>
                          <option>Female</option>
                          <option>Male</option>
                          <option>Other</option>
                        </select>
                      </div>

                      <div>
                        <label className="text-[11px] font-bold uppercase tracking-[0.12em] text-slate-500">Language</label>
                        <select value={form.language} onChange={(event) => update('language', event.target.value)} className={fieldClass}>
                          <option>English</option>
                          <option>Amharic</option>
                        </select>
                      </div>
                    </div>
                  </div>
                )}

                {tab === 'Work Information' && (
                  <div className="space-y-5">
                    <div className="grid gap-4 lg:grid-cols-2">
                      <div>
                        <label className="text-[11px] font-bold uppercase tracking-[0.12em] text-slate-500">Employee ID</label>
                        <input value={form.employeeId} readOnly className={`${fieldClass} cursor-not-allowed bg-slate-50`} />
                      </div>

                      <div>
                        <label className="text-[11px] font-bold uppercase tracking-[0.12em] text-slate-500">Department</label>
                        <input value={form.department} readOnly className={`${fieldClass} cursor-not-allowed bg-slate-50`} />
                      </div>

                      <div>
                        <label className="text-[11px] font-bold uppercase tracking-[0.12em] text-slate-500">Role</label>
                        <input value={form.role} readOnly className={`${fieldClass} cursor-not-allowed bg-slate-50`} />
                      </div>

                      <div>
                        <label className="text-[11px] font-bold uppercase tracking-[0.12em] text-slate-500">Work Location</label>
                        <input value={form.workLocation} onChange={(event) => update('workLocation', event.target.value)} className={fieldClass} />
                      </div>

                      <div>
                        <label className="text-[11px] font-bold uppercase tracking-[0.12em] text-slate-500">Member Since</label>
                        <input value={form.memberSince} readOnly className={`${fieldClass} cursor-not-allowed bg-slate-50`} />
                      </div>
                    </div>
                  </div>
                )}

                {tab === 'Preferences' && (
                  <div className="space-y-5">
                    <div className="grid gap-4 lg:grid-cols-2">
                      <label className="flex cursor-pointer items-center justify-between rounded-xl border border-slate-200 bg-slate-50 p-3">
                        <div>
                          <p className="text-sm font-bold text-slate-800">Email notifications</p>
                          <p className="text-[10px] text-slate-500">Receive system updates by email.</p>
                        </div>
                        <input
                          type="checkbox"
                          checked={form.notificationEmail}
                          onChange={(event) => update('notificationEmail', event.target.checked)}
                          className="h-4 w-4 rounded border-slate-300 text-emerald-600 focus:ring-emerald-500"
                        />
                      </label>

                      <label className="flex cursor-pointer items-center justify-between rounded-xl border border-slate-200 bg-slate-50 p-3">
                        <div>
                          <p className="text-sm font-bold text-slate-800">Desktop alerts</p>
                          <p className="text-[10px] text-slate-500">Show in-app popup notifications.</p>
                        </div>
                        <input
                          type="checkbox"
                          checked={form.desktopAlerts}
                          onChange={(event) => update('desktopAlerts', event.target.checked)}
                          className="h-4 w-4 rounded border-slate-300 text-emerald-600 focus:ring-emerald-500"
                        />
                      </label>

                      <label className="flex cursor-pointer items-center justify-between rounded-xl border border-slate-200 bg-slate-50 p-3">
                        <div>
                          <p className="text-sm font-bold text-slate-800">Weekly digest</p>
                          <p className="text-[10px] text-slate-500">Receive a summary of activity each week.</p>
                        </div>
                        <input
                          type="checkbox"
                          checked={form.weeklyDigest}
                          onChange={(event) => update('weeklyDigest', event.target.checked)}
                          className="h-4 w-4 rounded border-slate-300 text-emerald-600 focus:ring-emerald-500"
                        />
                      </label>

                      <label className="flex cursor-pointer items-center justify-between rounded-xl border border-slate-200 bg-slate-50 p-3">
                        <div>
                          <p className="text-sm font-bold text-slate-800">Public profile visibility</p>
                          <p className="text-[10px] text-slate-500">Allow your team to see your profile details.</p>
                        </div>
                        <input
                          type="checkbox"
                          checked={form.profileVisible}
                          onChange={(event) => update('profileVisible', event.target.checked)}
                          className="h-4 w-4 rounded border-slate-300 text-emerald-600 focus:ring-emerald-500"
                        />
                      </label>
                    </div>
                  </div>
                )}

                {tab === 'Security' && (
                  <form onSubmit={changePassword} className="space-y-5">
                    <div className="rounded-xl border border-blue-100 bg-blue-50 p-4">
                      <p className="text-sm font-bold text-slate-800">Change password</p>
                      <p className="mt-1 text-xs leading-5 text-slate-600">Use your current password to protect the account before setting a new one.</p>
                    </div>

                    <div className="grid gap-4 lg:grid-cols-2">
                      <label className="text-[11px] font-bold uppercase tracking-[0.12em] text-slate-500 lg:col-span-2">
                        Current password
                        <input type="password" autoComplete="current-password" value={passwordForm.currentPassword} onChange={(event) => updatePassword('currentPassword', event.target.value)} className={fieldClass} required />
                      </label>
                      <label className="text-[11px] font-bold uppercase tracking-[0.12em] text-slate-500">
                        New password
                        <input type="password" autoComplete="new-password" minLength={8} value={passwordForm.newPassword} onChange={(event) => updatePassword('newPassword', event.target.value)} className={fieldClass} required />
                      </label>
                      <label className="text-[11px] font-bold uppercase tracking-[0.12em] text-slate-500">
                        Confirm new password
                        <input type="password" autoComplete="new-password" minLength={8} value={passwordForm.confirmPassword} onChange={(event) => updatePassword('confirmPassword', event.target.value)} className={fieldClass} required />
                      </label>
                    </div>

                    {passwordNotice && <p className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-600">{passwordNotice}</p>}

                    <button type="submit" disabled={passwordSaving} className="inline-flex items-center gap-2 rounded-lg bg-[#164b37] px-4 py-2.5 text-xs font-bold text-white transition hover:bg-[#123e2e] disabled:cursor-wait disabled:opacity-60">
                      <ShieldCheck className="h-4 w-4" />
                      {passwordSaving ? 'Updating...' : 'Update password'}
                    </button>
                  </form>
                )}
              </div>

              <div className="mt-6 border-t border-slate-100 pt-5">
                <div className="flex flex-wrap gap-3">
                  <button
                    type="button"
                    onClick={save}
                    disabled={saving}
                    className="inline-flex items-center gap-2 rounded-lg bg-[#164b37] px-4 py-2.5 text-xs font-bold text-white transition hover:bg-[#123e2e] disabled:cursor-wait disabled:opacity-60"
                  >
                    <Save className="h-4 w-4" />
                    {saving ? 'Saving...' : 'Save Changes'}
                  </button>

                  <button
                    type="button"
                    onClick={reset}
                    className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-xs font-bold text-slate-700 transition hover:border-slate-300 hover:bg-slate-50"
                  >
                    <RotateCcw className="h-4 w-4" />
                    Reset
                  </button>

                  {saved && (
                    <span className="inline-flex items-center gap-1 rounded-lg bg-emerald-50 px-3 py-2 text-[10px] font-bold text-emerald-700">
                      <Check className="h-3.5 w-3.5" />
                      Saved
                    </span>
                  )}
                </div>
              </div>
            </div>
          </div>

          <div className="grid gap-4 md:grid-cols-3">
            {activityError && (
              <p role="alert" className="rounded-lg border border-rose-200 bg-rose-50 p-3 text-xs font-semibold text-rose-700 md:col-span-3">
                {activityError}
              </p>
            )}
            {summaryCards.map(({ title, value, subtitle, icon: Icon, tone }) => (
              <ActivityStat key={title} title={title} value={value} subtitle={subtitle} icon={Icon} tone={tone} />
            ))}
          </div>
        </div>
        <RequesterPageFooter />
      </main>
    </div>
  );
}
