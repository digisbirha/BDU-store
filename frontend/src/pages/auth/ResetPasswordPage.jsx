import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { ArrowLeft, CheckCircle2, Eye, EyeOff, Lock } from 'lucide-react';
import api from '../../services/api';
import bduLogo from '../../assets/logo.png';

export default function ResetPasswordPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [password, setPassword] = useState('');
  const [confirmation, setConfirmation] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const submit = async (event) => {
    event.preventDefault();
    setMessage('');
    setError('');
    if (!searchParams.get('token')) return setError('This reset link is missing its token. Request a new link.');
    if (password.length < 8) return setError('Use a password with at least 8 characters.');
    if (password !== confirmation) return setError('The passwords do not match.');
    setLoading(true);
    try {
      await api.post('/auth/reset-password', { token: searchParams.get('token'), password });
      setPassword('');
      setConfirmation('');
      navigate('/login?reset=success', { replace: true });
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'The password could not be reset. Please request a new link.');
    } finally {
      setLoading(false);
    }
  };

  return <main className="flex min-h-screen items-center justify-center bg-[#edf3f9] px-4 py-8"><section className="w-full max-w-md rounded-3xl border border-slate-200 bg-white p-6 shadow-xl sm:p-8"><div className="flex items-center gap-3"><img src={bduLogo} alt="Bahir Dar University logo" className="h-11 w-11 rounded-full object-cover" /><div><p className="text-sm font-extrabold text-slate-900">BDU Smart Store</p><p className="text-xs text-slate-500">Secure password recovery</p></div></div><div className="mt-8"><div className="flex h-12 w-12 items-center justify-center rounded-xl bg-blue-50 text-blue-700"><Lock className="h-6 w-6" /></div><h1 className="mt-5 text-2xl font-extrabold text-slate-900">Set a new password</h1><p className="mt-2 text-sm leading-6 text-slate-600">Choose a new password for your university account.</p></div>{message && <div className="mt-5 flex gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-800" role="status"><CheckCircle2 className="h-5 w-5 shrink-0" />{message}</div>}{error && <p className="mt-5 rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700" role="alert">{error}</p>}<form onSubmit={submit} className="mt-6 space-y-4"><label className="block text-sm font-semibold text-slate-700">New password<div className="relative mt-1.5"><input type={showPassword ? 'text' : 'password'} required autoComplete="new-password" value={password} onChange={(event) => setPassword(event.target.value)} className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 pr-12 text-sm outline-none focus:border-blue-400 focus:bg-white focus:ring-4 focus:ring-blue-100" /><button type="button" onClick={() => setShowPassword((value) => !value)} className="absolute right-3 top-1/2 -translate-y-1/2 rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700" aria-label={showPassword ? 'Hide password' : 'Show password'}>{showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}</button></div></label><label className="block text-sm font-semibold text-slate-700">Confirm password<input type={showPassword ? 'text' : 'password'} required autoComplete="new-password" value={confirmation} onChange={(event) => setConfirmation(event.target.value)} className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm outline-none focus:border-blue-400 focus:bg-white focus:ring-4 focus:ring-blue-100" /></label><button type="submit" disabled={loading || Boolean(message)} className="w-full rounded-xl bg-[#0f6ae8] px-4 py-3 text-sm font-bold text-white transition hover:bg-[#0d5bd2] disabled:cursor-not-allowed disabled:opacity-60">{loading ? 'Saving password...' : 'Reset password'}</button></form><Link to="/login" className="mt-6 inline-flex items-center gap-1.5 text-sm font-semibold text-blue-700 hover:underline"><ArrowLeft className="h-4 w-4" />Back to login</Link></section></main>;
}
