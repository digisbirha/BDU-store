import { useState } from 'react';
import api from '../services/api';

const NewsletterSignup = ({ darkMode = false }) => {
  const [email, setEmail] = useState('');
  const [status, setStatus] = useState('idle');
  const [message, setMessage] = useState('');

  const handleSubmit = async (event) => {
    event.preventDefault();
    setStatus('submitting');
    setMessage('');

    try {
      const response = await api.post('/newsletter', { email });
      setStatus('success');
      setMessage(response.data.message);
    } catch (error) {
      setStatus('error');
      setMessage(error.userMessage || 'The subscription could not be completed. Please try again.');
    }
  };

  const inputClass = darkMode
    ? 'bg-slate-800 border-slate-700 text-white placeholder-gray-600'
    : 'bg-white border-slate-300 text-slate-900 placeholder-slate-400';

  return (
    <div>
      <h4 className={`${darkMode ? 'text-white' : 'text-slate-900'} font-semibold mb-3`}>Newsletter</h4>
      <p className={`${darkMode ? 'text-gray-400' : 'text-slate-700'} text-xs mb-3`}>Subscribe to get system updates, tips, and important notices.</p>
      {status === 'success' ? (
        <p role="status" className="rounded border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm font-medium text-emerald-700">{message}</p>
      ) : (
        <form className="flex" onSubmit={handleSubmit}>
          <input
            type="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            placeholder="Enter your email"
            aria-label="Email address for newsletter"
            required
            disabled={status === 'submitting'}
            className={`min-w-0 flex-1 rounded-l border px-3 py-2 text-sm ${inputClass}`}
          />
          <button
            type="submit"
            disabled={status === 'submitting'}
            className={`rounded-r px-4 py-2 text-sm font-medium text-white transition disabled:cursor-not-allowed disabled:opacity-60 ${darkMode ? 'bg-blue-600 hover:bg-blue-700' : 'bg-blue-500 hover:bg-blue-600'}`}
          >
            {status === 'submitting' ? 'Sending...' : 'Subscribe'}
          </button>
        </form>
      )}
      {status === 'error' && <p role="alert" className="mt-2 text-xs text-red-500">{message}</p>}
    </div>
  );
};

export default NewsletterSignup;