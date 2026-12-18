import { useState } from "react";
import { Bell, Check, KeyRound, Save, ShieldCheck, UserRound } from "lucide-react";
import { useAuth } from "../../hooks/useAuth";
import authService from "../../services/authService";
import ClerkProfileAvatar from "../dashboards/ClerkProfileAvatar";
import { normalizeEthiopianPhone, validateEthiopianPhone } from "../../../../shared/ethiopianPhone.js";

const ADMIN_PROFILE_PHOTO_KEY = "adminProfilePhoto";
const ADMIN_PHOTO_UPDATED_EVENT = "bdu:admin-photo-updated";
const ADMIN_PROFILE_SETTINGS_KEY = "adminProfileSettings";

function readProfile(user) {
  try {
    return {
      name: user?.name || "System Administrator",
      email: user?.email || "admin@bdu.edu.et",
      phone: user?.phone || "",
      department: user?.department || "ICT and Systems Administration",
      emailAlerts: true,
      ...JSON.parse(localStorage.getItem(ADMIN_PROFILE_SETTINGS_KEY) || "{}"),
    };
  } catch {
    return { name: user?.name || "System Administrator", email: user?.email || "admin@bdu.edu.et", phone: user?.phone || "", department: user?.department || "ICT and Systems Administration", emailAlerts: true };
  }
}

function Field({ label, value, onChange, type = "text", disabled = false }) {
  return <label className="block"><span className="text-[10px] font-bold uppercase tracking-[0.12em] text-slate-500">{label}</span><input type={type} value={value} onChange={onChange} disabled={disabled} className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-xs text-slate-800 outline-none transition focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100 disabled:bg-slate-50 disabled:text-slate-500" /></label>;
}

export default function AdminProfileView() {
  const { user, login } = useAuth();
  const [profile, setProfile] = useState(() => readProfile(user));
  const [saved, setSaved] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const update = (key) => (event) => { setSaved(false); setProfile((current) => ({ ...current, [key]: event.target.value })); };
  const saveProfilePhoto = async (profilePhoto) => {
    const updatedUser = await authService.updateProfilePhoto(user, profilePhoto);
    login(updatedUser);
    setError("");
    setSaved(true);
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
      const response = await authService.updateProfile({ name: profile.name, email: profile.email, phone, profilePhoto: user?.profilePhoto || "" });
      if (response.data?.data) login(response.data.data);
      const updatedProfile = { ...profile, phone };
      setProfile(updatedProfile);
      localStorage.setItem(ADMIN_PROFILE_SETTINGS_KEY, JSON.stringify(updatedProfile));
      setSaved(true);
    } catch (requestError) {
      setError(requestError.response?.data?.message || "Profile changes could not be saved.");
    } finally {
      setSaving(false);
    }
  };

  return <form onSubmit={saveProfile} className="min-h-full bg-[#f7faf9] p-5 lg:p-8"><div className="mx-auto max-w-[1100px] space-y-5"><div><p className="text-[10px] font-bold uppercase tracking-[0.16em] text-emerald-700">Dashboard <span className="px-1 text-slate-400">›</span> Profile</p><div className="mt-1 flex flex-wrap items-end justify-between gap-3"><div><h2 className="text-2xl font-extrabold tracking-tight text-slate-950">Administrator Profile</h2><p className="mt-1 text-xs text-slate-500">Manage your identity, contact details, and secure system preferences.</p></div>{saved && <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-700"><Check className="h-4 w-4" />Saved successfully</span>}</div></div>{error && <p role="alert" className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700">{error}</p>}<section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm"><div className="bg-[#063b27] px-5 py-7 text-white sm:px-8"><div className="flex flex-wrap items-center gap-4"><ClerkProfileAvatar displayName={profile.name} profileLabel="Administrator" storageKey={ADMIN_PROFILE_PHOTO_KEY} updatedEvent={ADMIN_PHOTO_UPDATED_EVENT} onPhotoChange={saveProfilePhoto} className="h-20 w-20 border-white/40 bg-white/15 text-lg text-white" /><div><p className="text-[10px] font-bold uppercase tracking-[0.16em] text-emerald-200">System administration</p><h3 className="mt-1 text-xl font-extrabold">{profile.name}</h3><p className="mt-1 text-xs text-emerald-100">Select the photo to upload or replace it. Changes save to your administrator account immediately.</p></div></div></div><div className="grid gap-7 p-5 sm:p-8 lg:grid-cols-[1fr_0.85fr]"><div className="space-y-4"><div className="flex items-center gap-2 border-b border-slate-100 pb-3 text-sm font-extrabold text-slate-800"><UserRound className="h-4 w-4 text-emerald-700" />Personal details</div><Field label="Full name" value={profile.name} onChange={update("name")} disabled /><Field label="Work email" value={profile.email} onChange={update("email")} type="email" /><Field label="Phone number" value={profile.phone} onChange={update("phone")} type="tel" /></div><div className="space-y-4"><div className="flex items-center gap-2 border-b border-slate-100 pb-3 text-sm font-extrabold text-slate-800"><ShieldCheck className="h-4 w-4 text-emerald-700" />Access and alerts</div><Field label="Department" value={profile.department} onChange={update("department")} /><div className="flex items-center justify-between gap-4 rounded-lg border border-slate-200 p-3"><span className="flex items-start gap-2"><Bell className="mt-0.5 h-4 w-4 text-emerald-700" /><span><b className="block text-xs text-slate-800">Administrator alerts</b><small className="text-[10px] text-slate-500">Receive system and security notifications.</small></span></span><button type="button" role="switch" aria-checked={profile.emailAlerts} onClick={() => { setSaved(false); setProfile((current) => ({ ...current, emailAlerts: !current.emailAlerts })); }} className={`relative h-5 w-10 rounded-full ${profile.emailAlerts ? "bg-emerald-600" : "bg-slate-300"}`}><span className={`absolute top-0.5 h-4 w-4 rounded-full bg-white shadow transition ${profile.emailAlerts ? "left-5" : "left-0.5"}`} /></button></div><div className="rounded-lg border border-slate-200 bg-slate-50 p-3"><div className="flex flex-wrap items-center justify-between gap-3"><p className="flex items-center gap-2 text-xs font-bold text-slate-800"><KeyRound className="h-4 w-4 text-emerald-700" />Password and security</p><button type="button" onClick={() => window.dispatchEvent(new Event("bdu:open-password-change"))} className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-200 bg-white px-3 py-2 text-[10px] font-bold text-emerald-800 transition hover:border-emerald-300 hover:bg-emerald-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-600">Change password</button></div><p className="mt-2 text-[10px] leading-5 text-slate-500">Verify your current password before choosing a new one. Your administrator role and permissions are managed separately.</p></div></div></div><div className="flex justify-end border-t border-slate-100 px-5 py-4 sm:px-8"><button type="submit" disabled={saving} className="inline-flex items-center gap-2 rounded-lg bg-emerald-700 px-4 py-2.5 text-xs font-bold text-white transition hover:bg-emerald-800 disabled:cursor-wait disabled:opacity-60"><Save className="h-4 w-4" />{saving ? "Saving..." : "Save profile"}</button></div></section></div></form>;
}
