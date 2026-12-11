import { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Bell,
  CalendarDays,
  Camera,
  Check,
  CheckCircle2,
  ChevronDown,
  CircleUserRound,
  FileText,
  FileWarning,
  LayoutDashboard,
  LogOut,
  Mail,
  MapPin,
  Menu,
  Package,
  Phone,
  Plus,
  RotateCcw,
  Save,
  ShieldCheck,
  UserRound,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import api from '../../services/api';
import authService from '../../services/authService';
import notificationService from '../../services/notificationService';
import bduLogo from '../../assets/logo.png';
import RequesterPageFooter from '../../components/layout/RequesterPageFooter';

const navItems = [
  ['Dashboard', LayoutDashboard],
  ['New Request', Plus],
  ['My Requests', FileText],
  ['Material Returns', RotateCcw],
  ['Loss Reports', FileWarning],
  ['My Approvals', ShieldCheck],
  ['Items Catalog', Package],
  ['Profile', UserRound],
];

const tabs = ['Personal Information', 'Work Information', 'Preferences', 'Security'];
const profileFormKey = 'bdu-profile-form';

const initialForm = {
  fullName: '',
  username: '',
  email: '',
  alternateEmail: '',
  phone: '',
  birthDate: '',
  gender: 'Female',
  language: 'English',
  employeeId: '',
  department: '',
  role: 'Requester',
  workLocation: 'BDU Main Store',
  approver: '',
  memberSince: '10 February 2025',
  notificationEmail: true,
  desktopAlerts: true,
  weeklyDigest: true,
  profileVisible: true,
};

const fieldClass =
  'mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-xs text-slate-700 outline-none transition focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100';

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
  const { user, login, logout } = useAuth();
  const [tab, setTab] = useState('Personal Information');
  const [notice, setNoticeState] = useState('');
  const [saved, setSaved] = useState(false);
  const [saving, setSaving] = useState(false);
  const [passwordSaving, setPasswordSaving] = useState(false);
  const [passwordNotice, setPasswordNotice] = useState('');
  const [passwordForm, setPasswordForm] = useState({ currentPassword: '', newPassword: '', confirmPassword: '' });
  const [unreadCount, setUnreadCount] = useState(0);
  const [profilePhoto, setProfilePhoto] = useState(() => localStorage.getItem('bdu-profile-photo') || '');

  const resolveStoredProfile = () => {
    try {
      const stored = localStorage.getItem(profileFormKey);
      return stored ? JSON.parse(stored) : {};
    } catch {
      return {};
    }
  };

  const [form, setForm] = useState(() => {
    const stored = resolveStoredProfile();
    return {
      ...initialForm,
      ...stored,
      fullName: stored?.fullName || user?.name || '',
      email: stored?.email || user?.email || '',
      department: stored?.department || user?.department || '',
      role: stored?.role || user?.role || 'Requester',
      phone: stored?.phone || user?.phone || '',
      memberSince: stored?.memberSince || user?.memberSince || '10 February 2025',
    };
  });

  useEffect(() => {
    let active = true;
    const loadUnreadCount = async () => {
      try {
        const response = await notificationService.unreadCount();
        const count = Number(response.data?.data?.count ?? response.data?.count ?? 0);
        if (active) setUnreadCount(Number.isFinite(count) ? count : 0);
      } catch {
        if (active) setUnreadCount(0);
      }
    };

    void loadUnreadCount();
    const refreshInterval = window.setInterval(loadUnreadCount, 60000);
    return () => {
      active = false;
      window.clearInterval(refreshInterval);
    };
  }, []);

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

  const persistForm = (nextForm) => {
    localStorage.setItem(profileFormKey, JSON.stringify(nextForm));
  };

  const updateProfilePhoto = (event) => {
    const file = event.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      setNoticeState('Please choose an image file.');
      return;
    }

    if (file.size > 2 * 1024 * 1024) {
      setNoticeState('Profile photos must be 2 MB or smaller.');
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      const photo = String(reader.result);
      setProfilePhoto(photo);
      localStorage.setItem('bdu-profile-photo', photo);
      setNoticeState('Profile photo updated on this device.');
    };
    reader.readAsDataURL(file);
  };

  const removeProfilePhoto = () => {
    setProfilePhoto('');
    localStorage.removeItem('bdu-profile-photo');
    setNoticeState('Profile photo removed.');
  };

  const loadProfile = async () => {
    try {
      const { data } = await api.get('/auth/me');
      if (!data?.data) return;

      const nextForm = {
        ...initialForm,
        ...resolveStoredProfile(),
        fullName: data.data.name || '',
        email: data.data.email || '',
        department: data.data.department || '',
        role: data.data.role || 'Requester',
        phone: data.data.phone || '',
        employeeId: data.data.employeeId || '',
        username: data.data.username || '',
        memberSince: data.data.memberSince || '10 February 2025',
      };

      login(data.data);
      setForm(nextForm);
      persistForm(nextForm);
    } catch {
      setNotice('Unable to load your latest profile details.');
    }
  };

  useEffect(() => {
    void loadProfile();
  }, []);

  const save = async () => {
    if (saving) return;

    setSaving(true);
    setSaved(false);
    setNotice('');

    try {
      const payload = {
        name: form.fullName,
        email: form.email,
      };

      const { data } = await api.patch('/auth/me', payload);
      const nextForm = {
        ...form,
        fullName: data.data.name || form.fullName,
        email: data.data.email || form.email,
      };

      login({ ...user, ...data.data, name: nextForm.fullName, email: nextForm.email });
      persistForm(nextForm);
      setForm(nextForm);
      setSaved(true);
      setNotice('Profile changes saved successfully.');
    } catch (error) {
      setNotice(error.response?.data?.message || 'Profile information could not be updated.');
    } finally {
      setSaving(false);
    }
  };

  const reset = () => {
    const stored = resolveStoredProfile();
    const nextForm = {
      ...initialForm,
      ...stored,
      fullName: user?.name || stored?.fullName || '',
      email: user?.email || stored?.email || '',
      department: user?.department || stored?.department || '',
      role: user?.role || stored?.role || 'Requester',
      phone: user?.phone || stored?.phone || '',
      memberSince: stored?.memberSince || user?.memberSince || '10 February 2025',
    };

    setForm(nextForm);
    persistForm(nextForm);
    setSaved(false);
    setNotice('Profile changes reset.');
  };

  const selectNav = (label) => {
    if (label === 'Dashboard') navigate('/dashboard');
    if (label === 'New Request') navigate('/requests/create');
    if (label === 'My Requests') navigate('/requests/my-requests');
    if (label === 'Material Returns') navigate('/dashboard?section=material-returns');
    if (label === 'Loss Reports') navigate('/dashboard?section=loss-reports');
    if (label === 'My Approvals') navigate('/requests/my-approvals');
    if (label === 'Items Catalog') navigate('/items/catalog');
    if (label === 'Notifications') navigate('/notifications');
    if (label === 'Profile') window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const signOut = () => {
    logout();
    navigate('/login');
  };

  const initials = (form.fullName || 'A').split(' ').slice(0, 2).map((part) => part[0]).join('').toUpperCase();

  const summaryCards = useMemo(
    () => [
      { title: 'Requests', value: '18', subtitle: 'This year', icon: FileText, tone: 'bg-emerald-50 text-emerald-700' },
      { title: 'Approvals', value: '4', subtitle: 'Awaiting review', icon: CheckCircle2, tone: 'bg-sky-50 text-sky-700' },
      { title: 'Alerts', value: '2', subtitle: 'Need attention', icon: AlertTriangle, tone: 'bg-amber-50 text-amber-700' },
    ],
    []
  );

  return (
    <div className="flex min-h-screen bg-[#f8fbfa] text-slate-800">
      <aside className="hidden w-48 shrink-0 flex-col bg-[#124a35] text-white md:flex">
        <div className="flex items-center gap-3 border-b border-white/15 px-3 py-4">
          <div className="flex h-11 w-11 items-center justify-center rounded-lg bg-white p-1">
            <img src={bduLogo} alt="BDU Logo" className="h-full w-full object-contain" />
          </div>
          <div>
            <p className="text-[11px] font-bold">BDU Smart Store</p>
            <p className="text-[10px] text-emerald-100">Management System</p>
          </div>
        </div>

        <nav className="flex-1 space-y-1 px-2 py-5">
          {navItems.map(([label, Icon]) => (
            <button
              key={label}
              type="button"
              onClick={() => selectNav(label)}
              className={`flex w-full items-center gap-3 rounded-lg px-3 py-3 text-left text-[11px] font-semibold ${
                label === 'Profile' ? 'bg-[#2ca653] text-white shadow-sm' : 'text-emerald-50 hover:bg-white/10'
              }`}
            >
              <Icon className="h-4 w-4" />
              {label}
            </button>
          ))}

          <div className="my-5 border-t border-white/15" />

          <button
            type="button"
            onClick={() => selectNav('Notifications')}
            className="flex w-full items-center gap-3 rounded-lg px-3 py-3 text-left text-[11px] font-semibold text-emerald-50"
          >
            <Bell className="h-4 w-4" />
            Notifications
            {unreadCount > 0 && <span className="ml-auto rounded-full bg-blue-500 px-2 py-0.5 text-[10px]">{unreadCount}</span>}
          </button>
        </nav>

        <button type="button" onClick={signOut} className="mx-3 mb-5 flex items-center gap-3 border-t border-white/15 px-2 pt-5 text-[11px] font-semibold">
          <LogOut className="h-4 w-4" />
          Logout
        </button>
      </aside>

      <main className="min-w-0 flex-1">
        <header className="flex h-[72px] items-center justify-between border-b border-slate-200 bg-white px-5 lg:px-9">
          <div className="flex items-center gap-4">
            <Menu className="h-5 w-5 text-slate-500 md:hidden" />
            <div>
              <p className="text-[11px] font-bold text-slate-500">User workspace</p>
              <h1 className="text-xl font-extrabold text-[#164b37]">Profile</h1>
            </div>
          </div>

          <div className="flex items-center gap-4">
            <div className="hidden items-center gap-2 text-[10px] sm:flex">
              <CalendarDays className="h-4 w-4 text-slate-500" />
              <b>{new Intl.DateTimeFormat('en', { day: 'numeric', month: 'short', year: 'numeric' }).format(new Date())}</b>
            </div>

            <div className="flex items-center gap-2 border-l border-slate-200 pl-4">
              <div className="flex h-8 w-8 items-center justify-center overflow-hidden rounded-full bg-emerald-100">
                {profilePhoto ? (
                  <img src={profilePhoto} alt="Profile" className="h-full w-full object-cover" />
                ) : (
                  <CircleUserRound className="h-5 w-5 text-emerald-700" />
                )}
              </div>
              <div className="hidden text-left text-[10px] sm:block">
                <b>{form.fullName || 'Authenticated user'}</b>
                <p className="text-slate-500">{form.role || 'Requester'}</p>
              </div>
              <ChevronDown className="h-3 w-3 text-slate-500" />
            </div>
          </div>
        </header>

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

                <input id="profile-photo-input" type="file" accept="image/*" className="hidden" onChange={updateProfilePhoto} />

                <div className="mt-4">
                  <p className="text-lg font-black text-slate-900">{form.fullName || 'Authenticated user'}</p>
                  <p className="text-[11px] text-slate-500">{form.role || 'Requester'}</p>
                </div>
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
                    <p className="truncate text-xs text-slate-700">{form.workLocation || 'BDU Main Store'}</p>
                  </div>
                </div>

                <div className="flex items-center gap-3 rounded-xl bg-slate-50 p-3">
                  <CalendarDays className="h-4 w-4 text-slate-500" />
                  <div className="min-w-0">
                    <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-slate-500">Member since</p>
                    <p className="truncate text-xs text-slate-700">{form.memberSince || '10 February 2025'}</p>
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
                          <option>French</option>
                          <option>Arabic</option>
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
                        <input value={form.employeeId} onChange={(event) => update('employeeId', event.target.value)} className={fieldClass} />
                      </div>

                      <div>
                        <label className="text-[11px] font-bold uppercase tracking-[0.12em] text-slate-500">Department</label>
                        <input value={form.department} onChange={(event) => update('department', event.target.value)} className={fieldClass} />
                      </div>

                      <div>
                        <label className="text-[11px] font-bold uppercase tracking-[0.12em] text-slate-500">Role</label>
                        <input value={form.role} onChange={(event) => update('role', event.target.value)} className={fieldClass} />
                      </div>

                      <div>
                        <label className="text-[11px] font-bold uppercase tracking-[0.12em] text-slate-500">Work Location</label>
                        <input value={form.workLocation} onChange={(event) => update('workLocation', event.target.value)} className={fieldClass} />
                      </div>

                      <div>
                        <label className="text-[11px] font-bold uppercase tracking-[0.12em] text-slate-500">Approver</label>
                        <input value={form.approver} onChange={(event) => update('approver', event.target.value)} className={fieldClass} />
                      </div>

                      <div>
                        <label className="text-[11px] font-bold uppercase tracking-[0.12em] text-slate-500">Member Since</label>
                        <input value={form.memberSince} onChange={(event) => update('memberSince', event.target.value)} className={fieldClass} />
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
