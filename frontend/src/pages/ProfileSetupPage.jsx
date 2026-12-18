import { useState } from 'react';
import { Building2, Camera, CircleUserRound, LoaderCircle, MapPin, Phone, UserRound } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import api from '../services/api';
import { DEPARTMENTS } from '../../../shared/departments.js';
import { normalizeEthiopianPhone, validateEthiopianPhone } from '../../../shared/ethiopianPhone.js';

export default function ProfileSetupPage() {
  const navigate = useNavigate();
  const { user, login } = useAuth();
  const [form, setForm] = useState({
    name: user?.name || '',
    email: user?.email || '',
    phone: user?.phone || '',
    department: user?.department || '',
    campus: user?.campus || '',
  });
  const [profilePhoto, setProfilePhoto] = useState(user?.profilePhoto || '');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const update = (field, value) => {
    setForm((current) => ({ ...current, [field]: value }));
  };

  const handlePhotoChange = (event) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;

    if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type)) {
      setError('Choose a PNG, JPEG, or WebP profile image.');
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      setError('Profile images must be 2 MB or smaller.');
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result !== 'string') {
        setError('The selected profile image could not be read.');
        return;
      }
      setProfilePhoto(reader.result);
      setError('');
    };
    reader.onerror = () => setError('The selected profile image could not be read.');
    reader.readAsDataURL(file);
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (saving) return;

    const phoneError = validateEthiopianPhone(form.phone, { required: true });
    if (!form.name.trim() || form.name.trim().length < 2) {
      setError('Enter your full name.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) {
      setError('Enter a valid email address.');
      return;
    }
    if (phoneError) {
      setError(phoneError);
      return;
    }
    if (!form.department) {
      setError('Select your department.');
      return;
    }

    setSaving(true);
    setError('');

    try {
      const phone = normalizeEthiopianPhone(form.phone);
      const { data } = await api.patch('/auth/me', {
        name: form.name.trim(),
        email: form.email.trim().toLowerCase(),
        phone,
        department: form.department,
        campus: form.campus.trim(),
        profilePhoto,
        isProfileCompleted: true,
      });

      login(data.data);
      navigate('/dashboard', { replace: true });
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Your profile could not be completed.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <main className="min-h-screen bg-slate-100 px-4 py-10 text-slate-900">
      <div className="mx-auto w-full max-w-xl rounded-lg border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
        <div className="mb-7">
          <p className="text-xs font-bold uppercase tracking-[0.12em] text-emerald-700">Account setup</p>
          <h1 className="mt-2 text-2xl font-black">Complete your profile</h1>
          <p className="mt-2 text-sm text-slate-500">Add your contact and department details to continue.</p>
        </div>

        <form className="space-y-4" onSubmit={handleSubmit}>
          <div className="flex items-center gap-4 rounded-lg border border-slate-200 p-4">
            <div className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-full bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200">
              {profilePhoto
                ? <img src={profilePhoto} alt="Profile preview" className="h-full w-full object-cover" />
                : <CircleUserRound className="h-8 w-8" aria-hidden="true" />}
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-bold text-slate-700">Profile photo <span className="font-normal text-slate-400">(optional)</span></p>
              <p className="mt-1 text-xs text-slate-500">PNG, JPEG, or WebP · up to 2 MB</p>
              <label className="mt-2 inline-flex cursor-pointer items-center gap-2 rounded-lg border border-emerald-200 px-3 py-2 text-xs font-bold text-emerald-800 transition hover:bg-emerald-50">
                <Camera className="h-4 w-4" aria-hidden="true" />
                {profilePhoto ? 'Change photo' : 'Upload photo'}
                <input type="file" accept="image/png,image/jpeg,image/webp" className="sr-only" onChange={handlePhotoChange} />
              </label>
              {profilePhoto && (
                <button type="button" onClick={() => setProfilePhoto('')} className="ml-3 text-xs font-semibold text-slate-500 underline hover:text-slate-800">
                  Remove photo
                </button>
              )}
            </div>
          </div>

          <label className="block text-sm font-bold text-slate-700">
            Full name
            <span className="mt-1.5 flex items-center rounded-lg border border-slate-200 px-3 focus-within:border-emerald-500 focus-within:ring-2 focus-within:ring-emerald-100">
              <UserRound className="mr-2 h-4 w-4 text-slate-400" />
              <input className="h-11 w-full outline-none" value={form.name} onChange={(event) => update('name', event.target.value)} required />
            </span>
          </label>

          <label className="block text-sm font-bold text-slate-700">
            Email address
            <input className="mt-1.5 h-11 w-full rounded-lg border border-slate-200 px-3 outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100" type="email" value={form.email} onChange={(event) => update('email', event.target.value)} required />
          </label>

          <label className="block text-sm font-bold text-slate-700">
            Phone number
            <span className="mt-1.5 flex items-center rounded-lg border border-slate-200 px-3 focus-within:border-emerald-500 focus-within:ring-2 focus-within:ring-emerald-100">
              <Phone className="mr-2 h-4 w-4 text-slate-400" />
              <input className="h-11 w-full outline-none" value={form.phone} onChange={(event) => update('phone', event.target.value)} placeholder="+251 9..." required />
            </span>
          </label>

          <label className="block text-sm font-bold text-slate-700">
            Department
            <span className="mt-1.5 flex items-center rounded-lg border border-slate-200 px-3 focus-within:border-emerald-500 focus-within:ring-2 focus-within:ring-emerald-100">
              <Building2 className="mr-2 h-4 w-4 shrink-0 text-slate-400" />
              <select className="h-11 w-full bg-white outline-none" value={form.department} onChange={(event) => update('department', event.target.value)} required>
                <option value="">Select department</option>
                {DEPARTMENTS.map((department) => <option key={department} value={department}>{department}</option>)}
              </select>
            </span>
          </label>

          <label className="block text-sm font-bold text-slate-700">
            Campus or office location <span className="font-normal text-slate-400">(optional)</span>
            <span className="mt-1.5 flex items-center rounded-lg border border-slate-200 px-3 focus-within:border-emerald-500 focus-within:ring-2 focus-within:ring-emerald-100">
              <MapPin className="mr-2 h-4 w-4 text-slate-400" />
              <input className="h-11 w-full outline-none" value={form.campus} onChange={(event) => update('campus', event.target.value)} placeholder="Main Campus" />
            </span>
          </label>

          {error && <p role="alert" className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}

          <button type="submit" disabled={saving} className="flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-emerald-700 text-sm font-bold text-white disabled:cursor-not-allowed disabled:opacity-60">
            {saving && <LoaderCircle className="h-4 w-4 animate-spin" />}
            {saving ? 'Saving profile...' : 'Complete profile'}
          </button>
        </form>
      </div>
    </main>
  );
}
