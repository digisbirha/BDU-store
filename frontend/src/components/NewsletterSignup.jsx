import { useState } from 'react';
import { ArrowRight, CheckCircle2, Mail } from 'lucide-react';
import api from '../services/api';

const NewsletterSignup = ({ darkMode = false }) => {
  const [email, setEmail] = useState('');
  const [status, setStatus] = useState('idle');
  const [message, setMessage] = useState('');

  const handleSubmit = async (event) => {
    event.preventDefault();
    const normalizedEmail = email.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail) || normalizedEmail.length > 160) {
      setStatus('error');
      setMessage('Enter a valid email address.');
      return;
    }

    setStatus('submitting');
    setMessage('');

    try {
      const response = await api.post('/newsletter', { email: normalizedEmail });
      setStatus('success');
      setMessage(response.data.message);
    } catch (error) {
      setStatus('error');
      setMessage(error.userMessage || 'The subscription could not be completed. Please try again.');
    }
  };

  return (
    <section className={`relative overflow-hidden rounded-2xl border p-4 shadow-lg ${
      darkMode
        ? 'border-white/10 bg-gradient-to-br from-white/[0.08] to-white/[0.03] shadow-black/10'
        : 'border-blue-100 bg-gradient-to-br from-blue-50 to-white shadow-blue-900/5'
    }`} aria-busy={status === 'submitting'}>
      <div className="mb-4 flex items-start gap-3">
        <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
          darkMode ? 'bg-blue-400/15 text-blue-200' : 'bg-blue-100 text-[#0b4f8a]'
        }`}>
          <Mail className="h-5 w-5" aria-hidden="true" />
        </span>
        <div>
          <h4 className={`${darkMode ? 'text-white' : 'text-slate-900'} font-bold`}>Stay in the loop</h4>
          <p className={`${darkMode ? 'text-slate-300' : 'text-slate-600'} mt-1 text-xs leading-5`}>
            Get BDU Smart Store news, events, and important updates.
          </p>
        </div>
      </div>
      {status === 'success' ? (
        <div role="status" className={`rounded-xl border p-3 ${
          darkMode ? 'border-emerald-300/20 bg-emerald-400/10 text-emerald-100' : 'border-emerald-200 bg-emerald-50 text-emerald-800'
        }`}>
          <div className="flex items-start gap-2">
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <p className="text-sm font-semibold leading-5">{message}</p>
          </div>
          <button
            type="button"
            onClick={() => { setStatus('idle'); setMessage(''); setEmail(''); }}
            className={`mt-3 text-xs font-bold underline underline-offset-2 ${darkMode ? 'text-emerald-100 hover:text-white' : 'text-emerald-800 hover:text-emerald-950'}`}
          >
            Subscribe another email
          </button>
        </div>
      ) : (
        <>
          <form className="grid gap-2" onSubmit={handleSubmit}>
            <label className="sr-only" htmlFor="newsletter-email">Email address for newsletter</label>
            <input
              id="newsletter-email"
              type="email"
              value={email}
              onChange={(event) => {
                setEmail(event.target.value);
                if (status === 'error') { setStatus('idle'); setMessage(''); }
              }}
              placeholder="Enter your email"
              autoComplete="email"
              maxLength={160}
              aria-invalid={status === 'error'}
              aria-describedby={status === 'error' ? 'newsletter-email-error' : undefined}
              required
              disabled={status === 'submitting'}
              className={`min-w-0 rounded-xl border px-3 py-2.5 text-sm outline-none transition focus:ring-4 ${
                darkMode
                  ? 'border-white/15 bg-slate-950/30 text-white placeholder-slate-400 focus:border-blue-300 focus:ring-blue-400/20'
                  : 'border-slate-200 bg-white text-slate-900 placeholder-slate-400 focus:border-blue-400 focus:ring-blue-100'
              }`}
            />
            <button
              type="submit"
              disabled={status === 'submitting'}
              className={`inline-flex justify-self-end items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-extrabold text-white shadow-md transition hover:-translate-y-0.5 disabled:cursor-wait disabled:opacity-60 ${
                darkMode ? 'bg-blue-600 shadow-blue-950/30 hover:bg-blue-500' : 'bg-[#003366] shadow-blue-950/15 hover:bg-[#0b4f8a]'
              }`}
            >
              {status === 'submitting' ? 'Sending...' : 'Subscribe'}
              {status !== 'submitting' && <ArrowRight className="h-4 w-4" aria-hidden="true" />}
            </button>
          </form>
          {status === 'error' && <p id="newsletter-email-error" role="alert" className={`mt-2 text-xs font-semibold ${darkMode ? 'text-rose-300' : 'text-rose-700'}`}>{message}</p>}
        </>
      )}
    </section>
  );
};

export default NewsletterSignup;