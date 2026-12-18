import { useState } from "react";
import { Bell, Camera, Check, Eye, EyeOff, KeyRound, Save, ShieldCheck, UserRound } from "lucide-react";
import { useAuth } from "../../hooks/useAuth";
import authService from "../../services/authService";
import ClerkProfileAvatar from "./ClerkProfileAvatar";
import { normalizeEthiopianPhone, validateEthiopianPhone } from "../../../../shared/ethiopianPhone.js";

const PROFILE_SETTINGS_KEY = "clerkProfileSettings";

function readSettings(displayName, user) {
  try {
    return {
      email: user?.email || "clerk@bdu.edu.et",
      department: user?.department || "Procurement Office",
      phone: user?.phone || "",
      emailAlerts: true,
      ...JSON.parse(localStorage.getItem(PROFILE_SETTINGS_KEY) || "{}"),
      name: displayName,
    };
  } catch {
    return { name: displayName, email: user?.email || "clerk@bdu.edu.et", department: user?.department || "Procurement Office", phone: user?.phone || "", emailAlerts: true };
  }
}

function Field({ label, value, onChange, type = "text", disabled = false }) {
  return (
    <label className="block">
      <span className="text-[10px] font-bold uppercase tracking-[0.12em] text-slate-500">{label}</span>
      <input type={type} value={value} onChange={onChange} disabled={disabled} className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-xs text-slate-800 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100 disabled:bg-slate-50 disabled:text-slate-500" />
    </label>
  );
}

export default function ClerkProfileView({ displayName }) {
  const { user, login, logout } = useAuth();
  const resolvedDisplayName = displayName || user?.name || "Clerk";
  const [profile, setProfile] = useState(() => readSettings(resolvedDisplayName, user));
  const [saved, setSaved] = useState(false);
  const [saving, setSaving] = useState(false);
  const [changingPassword, setChangingPassword] = useState(false);
  const [passwords, setPasswords] = useState({ currentPassword: "", newPassword: "", confirmPassword: "" });
  const [showPasswords, setShowPasswords] = useState(false);
  const [passwordNotice, setPasswordNotice] = useState("");
  const [passwordError, setPasswordError] = useState("");
  const [error, setError] = useState("");

  const update = (key) => (event) => {
    setSaved(false);
    setProfile((current) => ({ ...current, [key]: event.target.value }));
  };

  const updatePassword = (key) => (event) => {
    setPasswordNotice("");
    setPasswordError("");
    setPasswords((current) => ({ ...current, [key]: event.target.value }));
  };

  const editPhoto = () => window.dispatchEvent(new Event("bdu:open-photo:clerkProfilePhoto"));

  const changePassword = async (event) => {
    event.preventDefault();
    setPasswordNotice("");
    setPasswordError("");
    if (passwords.newPassword !== passwords.confirmPassword) {
      setPasswordError("New password and confirmation do not match.");
      return;
    }
    if (passwords.newPassword.length < 8) {
      setPasswordError("New password must be at least 8 characters.");
      return;
    }
    setChangingPassword(true);
    try {
      await authService.changePassword(passwords.currentPassword, passwords.newPassword);
      setPasswords({ currentPassword: "", newPassword: "", confirmPassword: "" });
      setPasswordNotice("Password changed. Sign in again to continue.");
      await logout();
    } catch (requestError) {
      setPasswordError(requestError.response?.data?.message || "Password could not be changed.");
    } finally {
      setChangingPassword(false);
    }
  };

  const saveProfile = async (event) => {
    event.preventDefault();
    const phoneError = validateEthiopianPhone(profile.phone);
    if (phoneError) {
      setError(phoneError);
      return;
    }
    setSaving(true);
    setError("");
    const phone = normalizeEthiopianPhone(profile.phone);
    try {
      const response = await authService.updateProfile({ name: profile.name, email: profile.email, phone });
      const updatedUser = response.data?.data;
      if (updatedUser) login(updatedUser);
      const updatedProfile = { ...profile, phone };
      setProfile(updatedProfile);
      localStorage.setItem(PROFILE_SETTINGS_KEY, JSON.stringify(updatedProfile));
      setSaved(true);
    } catch (requestError) {
      setError(requestError.response?.data?.message || "Profile changes could not be saved.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={saveProfile} className="min-h-[calc(100vh-72px)] bg-[#f8fbff] p-4 sm:p-6 lg:p-8">
      <div className="mx-auto max-w-[1100px] space-y-5">
        <div>
          <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-blue-700">Dashboard <span className="px-1 text-slate-400">›</span> Profile</p>
          <div className="mt-1 flex flex-wrap items-end justify-between gap-3">
            <div><h1 className="text-2xl font-extrabold tracking-tight text-[#102b50]">Profile</h1><p className="mt-1 text-xs text-slate-500">Keep your Clerk identity and workspace preferences up to date.</p></div>
            {saved && <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-700"><Check className="h-4 w-4" />Saved to account</span>}
          </div>
        </div>
        {error && <p role="alert" className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700">{error}</p>}
        <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="bg-[#062b58] px-5 py-6 text-white sm:px-7">
            <div className="flex flex-wrap items-center gap-4"><ClerkProfileAvatar displayName={resolvedDisplayName} className="h-20 w-20 border-white/40 bg-white/15 text-lg text-white" /><div><p className="text-[10px] font-bold uppercase tracking-[0.16em] text-blue-200">Clerk workspace</p><h2 className="mt-1 text-xl font-extrabold">{resolvedDisplayName}</h2><p className="mt-1 text-xs text-blue-100">Profile image changes save to your account immediately.</p><button type="button" onClick={editPhoto} className="mt-3 inline-flex items-center gap-2 rounded-lg border border-white/30 px-3 py-2 text-[10px] font-bold text-white hover:bg-white/10"><Camera className="h-3.5 w-3.5" />Edit photo</button></div></div>
          </div>
          <div className="grid gap-6 p-5 sm:p-7 lg:grid-cols-[1fr_0.8fr]">
            <div className="space-y-4"><div className="flex items-center gap-2 border-b border-slate-100 pb-3 text-sm font-extrabold text-slate-800"><UserRound className="h-4 w-4 text-blue-700" />Personal details</div><Field label="Full name" value={profile.name} onChange={update("name")} disabled /><Field label="Work email" value={profile.email} onChange={update("email")} type="email" /><Field label="Phone number" value={profile.phone} onChange={update("phone")} type="tel" /></div>
            <div className="space-y-4"><div className="flex items-center gap-2 border-b border-slate-100 pb-3 text-sm font-extrabold text-slate-800"><ShieldCheck className="h-4 w-4 text-emerald-700" />Role and preferences</div><Field label="Department" value={profile.department} onChange={update("department")} /><div className="flex items-center justify-between gap-4 rounded-lg border border-slate-200 p-3"><span className="flex items-start gap-2"><Bell className="mt-0.5 h-4 w-4 text-blue-700" /><span><b className="block text-xs text-slate-800">Email alerts</b><small className="text-[10px] text-slate-500">Receive updates about assigned records.</small></span></span><button type="button" role="switch" aria-checked={profile.emailAlerts} onClick={() => { setSaved(false); setProfile((current) => ({ ...current, emailAlerts: !current.emailAlerts })); }} className={`relative h-5 w-10 rounded-full transition ${profile.emailAlerts ? "bg-emerald-600" : "bg-slate-300"}`}><span className={`absolute top-0.5 h-4 w-4 rounded-full bg-white shadow transition ${profile.emailAlerts ? "left-5" : "left-0.5"}`} /></button></div></div>
          </div>
          <div className="flex justify-end border-t border-slate-100 px-5 py-4 sm:px-7"><button type="submit" disabled={saving} className="inline-flex items-center gap-2 rounded-lg bg-blue-700 px-4 py-2.5 text-xs font-bold text-white shadow-sm transition hover:bg-blue-800 disabled:cursor-wait disabled:opacity-60"><Save className="h-4 w-4" />{saving ? "Saving..." : "Save profile"}</button></div>
        </section>
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7"><div className="flex items-center gap-2 border-b border-slate-100 pb-3 text-sm font-extrabold text-slate-800"><KeyRound className="h-4 w-4 text-blue-700" />Change password</div><p className="mt-2 text-[11px] text-slate-500">Your current password is required. Changing it signs out active sessions for your protection.</p>{passwordError && <p role="alert" className="mt-4 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700">{passwordError}</p>}{passwordNotice && <p role="status" className="mt-4 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-700">{passwordNotice}</p>}<form onSubmit={changePassword} className="mt-5 grid gap-4 sm:grid-cols-3"><label className="block"><span className="text-[10px] font-bold uppercase tracking-[0.12em] text-slate-500">Current password</span><input required type={showPasswords ? "text" : "password"} value={passwords.currentPassword} onChange={updatePassword("currentPassword")} className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 px-3 text-xs outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100" /></label><label className="block"><span className="text-[10px] font-bold uppercase tracking-[0.12em] text-slate-500">New password</span><input required minLength={8} type={showPasswords ? "text" : "password"} value={passwords.newPassword} onChange={updatePassword("newPassword")} className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 px-3 text-xs outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100" /></label><label className="block"><span className="text-[10px] font-bold uppercase tracking-[0.12em] text-slate-500">Confirm password</span><input required minLength={8} type={showPasswords ? "text" : "password"} value={passwords.confirmPassword} onChange={updatePassword("confirmPassword")} className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 px-3 text-xs outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100" /></label><div className="flex flex-wrap items-center gap-3 sm:col-span-3"><button type="button" onClick={() => setShowPasswords((current) => !current)} className="inline-flex items-center gap-2 rounded-lg border border-slate-200 px-3 py-2.5 text-[10px] font-bold text-slate-600 hover:bg-slate-50">{showPasswords ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}{showPasswords ? "Hide passwords" : "Show passwords"}</button><button type="submit" disabled={changingPassword} className="inline-flex items-center gap-2 rounded-lg bg-[#062b58] px-4 py-2.5 text-xs font-bold text-white hover:bg-[#0a3c73] disabled:cursor-wait disabled:opacity-60"><KeyRound className="h-4 w-4" />{changingPassword ? "Changing..." : "Change password"}</button></div></form></section>
      </div>
    </form>
  );
}
