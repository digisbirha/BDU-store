import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, Mail, Send, ShieldCheck } from 'lucide-react';
import api from '../../services/api';
import bduLogo from '../../assets/logo.png';

export default function ForgotPasswordPage() {
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const submit = async (event) => {
    event.preventDefault();
    setMessage('');
    setError('');
    if (!email.trim()) {
      setError('Please enter your university email address.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setError('Enter a valid university email address.');
      return;
    }
    setLoading(true);
    try {
      const response = await api.post('/auth/forgot-password', { email: email.trim().toLowerCase() });
      if (response.data.resetUrl) {
        const resetUrl = new URL(response.data.resetUrl, window.location.origin);
        const token = resetUrl.searchParams.get('token');
        if (token) {
          navigate(`/reset-password?token=${encodeURIComponent(token)}`);
          return;
        }
      }
      setMessage(response.data.message);
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Unable to submit the reset request. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return <main className="flex min-h-screen items-center justify-center bg-[#edf3f9] px-4 py-8"><section className="w-full max-w-md rounded-3xl border border-slate-200 bg-white p-6 shadow-xl sm:p-8"><div className="flex items-center gap-3"><img src={bduLogo} alt="Bahir Dar University logo" className="h-11 w-11 rounded-full object-cover" /><div><p className="text-sm font-extrabold text-slate-900">BDU Smart Store</p><p className="text-xs text-slate-500">Secure password recovery</p></div></div><div className="mt-8"><div className="flex h-12 w-12 items-center justify-center rounded-xl bg-blue-50 text-blue-700"><Mail className="h-6 w-6" /></div><h1 className="mt-5 text-2xl font-extrabold text-slate-900">Forgot password?</h1><p className="mt-2 text-sm leading-6 text-slate-600">Enter your university email and we will send a secure, time-limited reset link if the account is active.</p></div>{message && <p className="mt-5 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-800" role="status">{message}</p>}{error && <p className="mt-5 rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700" role="alert">{error}</p>}<form onSubmit={submit} className="mt-6 space-y-4"><label className="block text-sm font-semibold text-slate-700">University email<input type="email" required autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} placeholder="name@bdu.edu.et" className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm outline-none focus:border-blue-400 focus:bg-white focus:ring-4 focus:ring-blue-100" /></label><button type="submit" disabled={loading} className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#0f6ae8] px-4 py-3 text-sm font-bold text-white transition hover:bg-[#0d5bd2] disabled:cursor-not-allowed disabled:opacity-60"><Send className="h-4 w-4" />{loading ? 'Sending secure link...' : 'Send reset link'}</button></form><div className="mt-5 flex items-center gap-2 text-xs text-emerald-700"><ShieldCheck className="h-4 w-4" />Reset links expire after 15 minutes.</div><Link to="/login" className="mt-6 inline-flex items-center gap-1.5 text-sm font-semibold text-blue-700 hover:underline"><ArrowLeft className="h-4 w-4" />Back to login</Link></section></main>;
}
