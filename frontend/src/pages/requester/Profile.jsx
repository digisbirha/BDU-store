import { useEffect, useState } from 'react';
import { Bell, CalendarDays, Camera, ChevronDown, CircleUserRound, ClipboardList, FileText, LayoutDashboard, LogOut, Menu, Package, Plus, Save, Settings, ShieldCheck, UserRound, LockKeyhole, MapPin, Phone, Mail, CalendarDays as CalendarIcon, AlertTriangle, RotateCcw, Clock3, CheckCircle2, XCircle } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import api from '../../services/api';
import bduLogo from '../../assets/logo.png';

export { default } from './Profile.new';

const navItems = [['Dashboard', LayoutDashboard], ['New Request', Plus], ['My Requests', FileText], ['My Approvals', ShieldCheck], ['Items Catalog', Package], ['Profile', UserRound]];
const initialForm = { fullName: '', username: '', email: '', alternateEmail: '', phone: '', birthDate: '', gender: '', language: 'English' };
const fieldClass = 'mt-1.5 w-full rounded-lg border border-slate-200 px-3 py-2.5 text-xs outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100';

function ActivityStat({ title, value, subtitle, icon: Icon, tone }) {
  return <div className={`flex items-start gap-3 rounded-lg p-4 ${tone}`}><Icon className="h-5 w-5 shrink-0" /><div><b className="text-2xl text-slate-900">{value}</b><p className="text-[11px] font-bold text-slate-700">{title}</p><small className="text-[10px] text-slate-500">{subtitle}</small></div></div>;
}

function ProfilePage() {
  const navigate = useNavigate();
  const { user, login, logout } = useAuth();
  const [form, setForm] = useState({ ...initialForm, fullName: user?.name || '', email: user?.email || '', phone: user?.phone || '', department: user?.department || '' });
  const [tab, setTab] = useState('Personal Information');
  const [notice, setNoticeState] = useState('');
  const [saved, setSaved] = useState(false);
  const [saving, setSaving] = useState(false);
  const [profilePhoto, setProfilePhoto] = useState(() => localStorage.getItem('bdu-profile-photo') || '');
  const setNotice = (message) => { if (message === 'Password change flow is ready for secure account verification.') { window.dispatchEvent(new Event('bdu:open-password-change')); return; } if (message === 'You have 2 workflow notifications.') { navigate('/notifications'); return; } setNoticeState(message); };
  const update = (field, value) => { setSaved(false); setForm((current) => ({ ...current, [field]: value })); };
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
  const removeProfilePhoto = () => { setProfilePhoto(''); localStorage.removeItem('bdu-profile-photo'); setNoticeState('Profile photo removed.'); };
  const loadProfile = async () => {
    let mounted = true;
    try {
      const { data } = await api.get('/auth/me');
      if (!mounted || !data.data) return;
      login(data.data);
      setForm((current) => ({ ...current, fullName: data.data.name || current.fullName, email: data.data.email || current.email, department: data.data.department || current.department, phone: data.data.phone || current.phone }));
    } catch { if (mounted) setNoticeState('Unable to load your latest profile details.'); }
    return () => { mounted = false; };
  };
  useEffect(() => {
    void loadProfile();
    const refreshInterval = window.setInterval(loadProfile, 60000);
    return () => window.clearInterval(refreshInterval);
  }, []);
  const save = async () => {
    if (saving) return;
    setSaving(true); setSaved(false); setNotice('');
    try {
      const { data } = await api.patch('/auth/me', { name: form.fullName, email: form.email });
      const updatedUser = { ...user, ...data.data, name: data.data.name, email: data.data.email };
      login(updatedUser);
      localStorage.setItem('bdu-profile', JSON.stringify(form));
      setForm((current) => ({ ...current, fullName: data.data.name, email: data.data.email }));
      setSaved(true); setNotice('Profile changes saved successfully.');
    } catch (error) { setNotice(error.response?.data?.message || 'Profile information could not be updated.'); } finally { setSaving(false); }
  };
  const reset = () => { setForm((current) => ({ ...initialForm, fullName: user?.name || current.fullName, email: user?.email || current.email, phone: user?.phone || current.phone, department: user?.department || current.department })); setSaved(false); setNotice('Profile changes reset.'); };
  const selectNav = (label) => { if (label === 'Dashboard') navigate('/dashboard'); if (label === 'New Request') navigate('/requests/create'); if (label === 'My Requests') navigate('/requests/my-requests'); if (label === 'My Approvals') navigate('/requests/my-approvals'); if (label === 'Items Catalog') navigate('/items/catalog'); if (label === 'Profile') window.scrollTo({ top: 0, behavior: 'smooth' }); };
  const signOut = () => { logout(); navigate('/login'); };
  const name = form.fullName || 'Authenticated user';

  return <div className="flex min-h-screen bg-[#f8fbfa] text-slate-800"><aside className="hidden w-48 shrink-0 flex-col bg-[#124a35] text-white md:flex"><div className="flex items-center gap-3 border-b border-white/15 px-3 py-4"><div className="flex h-11 w-11 items-center justify-center rounded-lg bg-white p-1"><img src={bduLogo} alt="BDU Logo" className="h-full w-full object-contain" /></div><div><p className="text-[11px] font-bold">BDU Smart Store</p><p className="text-[10px] text-emerald-100">Management System</p></div></div><nav className="flex-1 space-y-1 px-2 py-5">{navItems.map(([label, Icon]) => <button key={label} type="button" onClick={() => selectNav(label)} className={`flex w-full items-center gap-3 rounded-lg px-3 py-3 text-left text-[11px] font-semibold ${label === 'Profile' ? 'bg-[#2ca653] text-white shadow-sm' : 'text-emerald-50 hover:bg-white/10'}`}><Icon className="h-4 w-4" />{label}</button>)}<div className="my-5 border-t border-white/15" /><button type="button" onClick={() => setNotice('You have 2 workflow notifications.')} className="flex w-full items-center gap-3 rounded-lg px-3 py-3 text-left text-[11px] font-semibold text-emerald-50"><Bell className="h-4 w-4" />Notifications<span className="ml-auto rounded-full bg-blue-500 px-2 py-0.5 text-[10px]">2</span></button></nav><button type="button" onClick={signOut} className="mx-3 mb-5 flex items-center gap-3 border-t border-white/15 px-2 pt-5 text-[11px] font-semibold"><LogOut className="h-4 w-4" />Logout</button></aside><main className="min-w-0 flex-1"><header className="flex h-[72px] items-center justify-between border-b border-slate-200 bg-white px-5 lg:px-9"><div className="flex items-center gap-4"><Menu className="h-5 w-5" /><div><p className="text-[11px] font-bold text-slate-500">User workspace</p><h1 className="text-xl font-extrabold text-[#164b37]">Profile</h1></div></div><div className="flex items-center gap-4"><div className="hidden items-center gap-2 text-[10px] sm:flex"><CalendarDays className="h-4 w-4" /><b>20 Aug 2026</b></div><button type="button" onClick={() => setNotice('Password change flow is ready for secure account verification.')} className="hidden items-center gap-2 rounded-lg border border-emerald-300 px-4 py-2.5 text-xs font-bold text-emerald-700 sm:flex"><LockKeyhole className="h-4 w-4" />Change Password</button><div className="flex items-center gap-2 border-l border-slate-200 pl-4"><div className="group relative"><div className="flex h-8 w-8 items-center justify-center overflow-hidden rounded-full bg-emerald-100 text-emerald-700">{profilePhoto ? <img src={profilePhoto} alt="Profile" className="h-full w-full object-cover" /> : <CircleUserRound className="h-5 w-5" />}</div><label className="absolute -bottom-1 -right-1 flex h-4 w-4 cursor-pointer items-center justify-center rounded-full bg-emerald-700 text-white" title="Upload profile photo"><Camera className="h-2.5 w-2.5" /><input type="file" accept="image/*" onChange={updateProfilePhoto} className="sr-only" /></label></div><div className="hidden text-left text-[10px] sm:block"><b>{name}</b><p className="text-slate-500">User</p></div><ChevronDown className="h-3 w-3" /></div></div></header><div className="mx-auto max-w-[1500px] space-y-5 p-5 lg:p-8"><div><h2 className="text-lg font-extrabold text-slate-900">Profile</h2><p className="mt-1 text-sm text-slate-500">View and manage your personal information and account settings.</p></div><div className="grid gap-5 xl:grid-cols-[240px_minmax(0,1fr)]"><aside className="rounded-xl border border-slate-200 bg-white shadow-sm"><div className="flex flex-col items-center border-b border-slate-100 p-6"><div className="flex h-24 w-24 items-center justify-center rounded-full bg-emerald-50 text-3xl font-extrabold text-emerald-700">{name.split(' ').map((part) => part[0]).join('').slice(0, 2)}</div><h2 className="mt-3 text-base font-extrabold">{name}</h2><p className="text-xs font-semibold text-emerald-700">User</p></div><div className="space-y-4 p-5 text-xs"><p className="flex gap-3"><Mail className="h-4 w-4 text-slate-500" /><span><b>Email</b><small className="mt-1 block text-slate-500">{form.email}</small></span></p><p className="flex gap-3"><Phone className="h-4 w-4 text-slate-500" /><span><b>Phone</b><small className="mt-1 block text-slate-500">{form.phone}</small></span></p><p className="flex gap-3"><ClipboardList className="h-4 w-4 text-slate-500" /><span><b>Department</b><small className="mt-1 block text-slate-500">{form.department}</small></span></p><p className="flex gap-3"><MapPin className="h-4 w-4 text-slate-500" /><span><b>Location</b><small className="mt-1 block text-slate-500">BDU Main Store</small></span></p><p className="flex gap-3"><CalendarIcon className="h-4 w-4 text-slate-500" /><span><b>Member Since</b><small className="mt-1 block text-slate-500">10 February 2025</small></span></p><p className="flex items-center gap-3 border-t border-slate-100 pt-4"><i className="h-2.5 w-2.5 rounded-full bg-emerald-600" /><b>Account Status</b><span className="ml-auto rounded bg-emerald-50 px-2 py-1 text-[10px] font-bold text-emerald-700">Active</span></p></div></aside><section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm lg:p-7"><div className="flex gap-6 overflow-x-auto border-b border-slate-100 pb-3 text-xs font-bold">{['Personal Information', 'Work Information', 'Preferences'].map((item) => <button key={item} type="button" onClick={() => setTab(item)} className={`whitespace-nowrap border-b-2 pb-3 ${tab === item ? 'border-emerald-600 text-emerald-700' : 'border-transparent text-slate-500'}`}>{item}</button>)}</div>{tab === 'Personal Information' ? <><div className="mt-6 grid gap-x-6 gap-y-5 md:grid-cols-2"><label className="text-xs font-bold">Full Name *<input value={form.fullName} onChange={(event) => update('fullName', event.target.value)} className={fieldClass} /></label><label className="text-xs font-bold">Username *<input value={form.username} onChange={(event) => update('username', event.target.value)} className={fieldClass} /></label><label className="text-xs font-bold">Email Address *<input type="email" value={form.email} onChange={(event) => update('email', event.target.value)} className={fieldClass} /></label><label className="text-xs font-bold">Alternate Email<input type="email" value={form.alternateEmail} onChange={(event) => update('alternateEmail', event.target.value)} className={fieldClass} /></label><label className="text-xs font-bold">Phone Number *<input value={form.phone} onChange={(event) => update('phone', event.target.value)} className={fieldClass} /></label><label className="text-xs font-bold">Date of Birth<input type="date" value={form.birthDate} onChange={(event) => update('birthDate', event.target.value)} className={fieldClass} /></label><label className="text-xs font-bold">Gender<select value={form.gender} onChange={(event) => update('gender', event.target.value)} className={fieldClass}><option>Female</option><option>Male</option><option>Prefer not to say</option></select></label><label className="text-xs font-bold">Language<select value={form.language} onChange={(event) => update('language', event.target.value)} className={fieldClass}><option>English</option><option>Amharic</option></select></label></div><div className="mt-6 flex gap-3"><button type="button" onClick={save} className="flex items-center gap-2 rounded-lg bg-[#087f3f] px-4 py-2.5 text-xs font-bold text-white"><Save className="h-4 w-4" />{saved ? 'Saved' : 'Save Changes'}</button><button type="button" onClick={reset} className="flex items-center gap-2 rounded-lg border border-slate-300 px-4 py-2.5 text-xs font-bold text-slate-700"><RotateCcw className="h-4 w-4" />Reset</button></div></> : <div className="mt-6 rounded-lg bg-slate-50 p-6 text-sm text-slate-600">{tab === 'Work Information' ? 'Your department, location, role, and reporting relationships are managed by the university store administrator.' : 'Smart notifications and language preferences can be configured here. Current language: English.'}</div>}</section></div><section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm"><div className="mb-4 flex items-center gap-2"><ActivityIcon /><div><h2 className="text-sm font-extrabold">Account Activity</h2><p className="text-[11px] text-slate-500">Overview of your recent account activity.</p></div></div><div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4"><ActivityStat title="Total Requests" value="76" subtitle="All Time" icon={ClipboardList} tone="bg-emerald-50" /><ActivityStat title="Pending Requests" value="10" subtitle="Awaiting Approval" icon={Clock3} tone="bg-amber-50" /><ActivityStat title="Approved Requests" value="52" subtitle="All Time" icon={CheckCircle2} tone="bg-emerald-50" /><ActivityStat title="Rejected Requests" value="14" subtitle="All Time" icon={XCircle} tone="bg-red-50" /></div></section><section className="flex flex-col gap-4 rounded-xl border border-red-100 bg-white p-5 shadow-sm sm:flex-row sm:items-center sm:justify-between"><div className="flex gap-3"><AlertTriangle className="h-5 w-5 text-red-600" /><div><h2 className="text-sm font-extrabold">Danger Zone</h2><p className="mt-1 text-[11px] text-slate-500">These actions are sensitive and cannot be undone.</p></div></div><button type="button" onClick={() => setNotice('Account deactivation requires administrator confirmation.')} className="rounded-lg border border-red-300 px-4 py-2.5 text-xs font-bold text-red-600">Deactivate Account</button></section>{notice && <div className="rounded-lg border border-blue-100 bg-blue-50 px-4 py-3 text-xs font-semibold text-blue-700">{notice}</div>}</div></main></div>;
}

function ActivityIcon() { return <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-50 text-emerald-700"><Settings className="h-4 w-4" /></div>; }
