import { useEffect, useState } from 'react';
import { Navigate, useLocation, useNavigate, Link } from 'react-router-dom';
import { AlertCircle, ArrowLeft, ArrowRight, Check, Clock3, Eye, EyeOff, Lock, LoaderCircle, LogIn, Mail, ShieldCheck } from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';
import { useLanguage } from '../../hooks/useLanguage';
import authService from '../../services/authService';
import campusImage from '../../assets/image5.png';
import bduLogo from '../../assets/logo.png';

const resetSuccessMessage = 'Your password has been reset. You can now sign in.';

const Login = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { user, token, login: setAuthUser } = useAuth();
  const { t } = useLanguage();
  const [showPassword, setShowPassword] = useState(false);
  const [formData, setFormData] = useState({ email: '', password: '' });
  const [error, setError] = useState('');
  const [notice, setNotice] = useState(() => new URLSearchParams(window.location.search).get('reset') === 'success' ? resetSuccessMessage : '');
  const [loading, setLoading] = useState(false);
  const [loginAttemptFailed, setLoginAttemptFailed] = useState(false);
  const [lockoutSeconds, setLockoutSeconds] = useState(0);
  const [failedAttempts, setFailedAttempts] = useState(0);

  useEffect(() => {
    if (lockoutSeconds <= 0) return undefined;
    const timer = window.setTimeout(() => setLockoutSeconds((seconds) => seconds - 1), 1000);
    return () => window.clearTimeout(timer);
  }, [lockoutSeconds]);

  const routeMap = {
    admin: '/dashboard',
    requester: '/dashboard',
    head: '/dashboard',
    property_admin: '/dashboard',
    storekeeper: '/dashboard',
    clerk: '/dashboard',
  };

  const dashboardPath = routeMap[user?.role?.toLowerCase().trim()] || '/dashboard';
  const redirectTarget = new URLSearchParams(location.search).get('redirect');
  const safeRedirect = redirectTarget?.startsWith('/') && !redirectTarget.startsWith('//') ? redirectTarget : dashboardPath;

  useEffect(() => {
    const params = new URLSearchParams(location.search);
    const resetSuccess = params.get('reset') === 'success';
    if (resetSuccess) {
      window.history.replaceState({}, '', '/login');
      return;
    }
  }, [location.search]);

  if (token && user) return <Navigate to={safeRedirect} replace />;

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (lockoutSeconds > 0) return;
    setError('');
    setNotice('');
    setLoginAttemptFailed(false);

    const email = formData.email.trim().toLowerCase();
    const password = formData.password;
    if (!email) {
      setError('Please enter your email address.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setError('Enter a valid university email address.');
      return;
    }
    if (!password) {
      setError('Please enter your password.');
      return;
    }

    setLoading(true);

    try {
      const response = await authService.login(email, password);
      const { user, token } = response.data;
      setAuthUser(user, token);
      setFailedAttempts(0);
      const normalizedRole = user?.role?.toLowerCase().trim();
      const destination = new URLSearchParams(location.search).get('redirect');
      const safeDestination = destination?.startsWith('/') && !destination.startsWith('//') ? destination : routeMap[normalizedRole] || '/dashboard';
      navigate(safeDestination, { replace: true });
    } catch (err) {
      setLoginAttemptFailed(true);
      const status = err.response?.status;
      const retryAfter = Number(err.response?.headers?.['retry-after']);
      if (status === 429) {
        setLockoutSeconds(Number.isFinite(retryAfter) && retryAfter > 0 ? retryAfter : 60);
      } else if (status === 401) {
        setFailedAttempts((attempts) => attempts + 1);
      }
      const serverMessage = err.response?.data?.message;
      const message = serverMessage || (status === 429
        ? `Too many login attempts. Please wait ${Number.isFinite(retryAfter) && retryAfter > 0 ? retryAfter : 60} seconds and try again.`
        : status === 403
          ? 'Your account does not have permission to access this system.'
          : status >= 500
            ? 'Something went wrong on the server. Please try again later.'
            : !err.response
              ? 'Unable to connect to the server. Please try again.'
              : 'Incorrect email or password. Please try again.');
      setError(message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[radial-gradient(circle_at_top_left,_rgba(32,116,196,0.16),_transparent_32rem),linear-gradient(135deg,#eef5f8_0%,#f8faf9_52%,#e7f0ee_100%)] px-4 py-5 text-slate-800 sm:px-6 sm:py-8 lg:px-8">
      <div className="mx-auto max-w-6xl overflow-hidden rounded-[30px] border border-white/80 bg-white/95 shadow-[0_28px_80px_rgba(16,47,73,0.16)] backdrop-blur-sm">
        <div className="grid min-h-0 md:min-h-[680px] lg:min-h-[720px] md:grid-cols-[0.92fr_1.08fr]">
          <aside className="relative hidden overflow-hidden bg-[#071f4a] md:block">
            <div
              className="absolute inset-0"
              style={{
                backgroundImage: `linear-gradient(135deg, rgba(7,31,74,0.82), rgba(13,68,140,0.72)), url(${campusImage})`,
                backgroundSize: 'cover',
                backgroundPosition: 'center',
              }}
            />

            <div className="relative z-10 flex h-full flex-col justify-between p-8 xl:p-11">
              <div className="flex items-center gap-3 text-white">
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-white/20 bg-white/12 shadow-lg shadow-sky-950/20 backdrop-blur-sm">
                  <img src={bduLogo} alt="BDU Logo" className="h-8 w-8 object-contain" />
                </div>
                <div>
                  <h1 className="text-lg font-extrabold tracking-tight">BDU Smart Store</h1>
                  <p className="text-[11px] font-medium uppercase tracking-[0.18em] text-blue-100/75">Staff portal</p>
                </div>
              </div>

              <div className="max-w-[420px] text-white">
                <p className="mb-3 flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.28em] text-blue-200/90">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-300 shadow-[0_0_0_4px_rgba(110,231,183,0.15)]" />
                  Secure access
                </p>
                <h2 className="text-[2.65rem] font-extrabold leading-[1.06] tracking-tight xl:text-[3.15rem]">
                  Smarter Store.<br />
                  <span className="text-sky-300">Stronger University.</span>
                </h2>
                <p className="mt-5 max-w-[390px] text-sm leading-7 text-blue-100/90">
                  Efficiently manage store requests, inventory, approvals, and reporting through one secure university-wide platform.
                </p>
              </div>

              <div className="space-y-2.5">
                {[
                  'Request & approval tracking',
                  'Inventory and stock visibility',
                  'Role-based secure access'
                ].map((item) => (
                  <div key={item} className="flex items-center gap-3 rounded-xl border border-white/10 bg-slate-950/15 px-3 py-2.5 text-sm text-blue-50 shadow-sm backdrop-blur-sm">
                    <div className="flex h-7 w-7 items-center justify-center rounded-full bg-[#1a7ae8] text-white shadow-[0_5px_14px_rgba(26,122,232,0.35)]">
                      <Check className="h-4 w-4" />
                    </div>
                    <span>{item}</span>
                  </div>
                ))}
                <div className="flex items-center gap-2 pt-2 text-[11px] font-medium text-blue-100/65">
                  <ShieldCheck className="h-3.5 w-3.5 text-emerald-300" />
                  <span>Protected access for authorized university staff</span>
                </div>
              </div>
            </div>
          </aside>

          <main className="flex items-center justify-center border-t border-slate-100 bg-white px-6 py-8 sm:px-8 sm:py-12 md:border-l md:border-t-0 lg:px-16">
            <div className="w-full max-w-md">
              <div className="mb-7 flex flex-col gap-3 text-xs font-medium uppercase tracking-[0.2em] text-slate-500 sm:flex-row sm:items-center sm:justify-between">
                <button
                  type="button"
                  onClick={() => navigate('/')}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-[10px] font-bold normal-case tracking-normal text-slate-600 transition hover:border-blue-300 hover:bg-blue-50 hover:text-blue-700"
                  aria-label="Back to home page"
                >
                  <ArrowLeft className="h-3.5 w-3.5" />
                  Back to home
                </button>
                <div className="flex flex-wrap items-center gap-2 sm:justify-end">
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-100 bg-emerald-50 px-2.5 py-1.5 text-[10px] font-bold text-emerald-700">
                    <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                    Secure system
                  </span>
                </div>
              </div>

              <div className="px-0 py-2 sm:py-5">
                <div className="mx-auto flex h-[74px] w-[74px] items-center justify-center rounded-full border-4 border-[#5aaee8] bg-white p-1 shadow-[0_12px_25px_rgba(15,106,232,0.22)] ring-2 ring-[#d4af37]/60">
                  <img src={bduLogo} alt="Bahir Dar University logo" className="h-full w-full rounded-full object-cover" />
                </div>

                {loginAttemptFailed && (
                  <div className="mt-6 flex items-center gap-2 rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs font-semibold text-amber-800" aria-live="polite">
                    <ShieldCheck className="h-4 w-4 shrink-0" />
                    <span>Sign-in protection is active. Check your credentials.</span>
                  </div>
                )}

                <div className="mt-6 text-center">
                  <p className="text-xs font-bold uppercase tracking-[0.24em] text-[#1674b8]">University operations</p>
                  <h3 className="mt-2 text-[2.1rem] font-extrabold tracking-tight text-slate-900">Welcome back</h3>
                  <p className="mx-auto mt-2 max-w-xs text-sm leading-6 text-slate-500">Sign in with your approved account to continue managing store operations.</p>
                </div>

                {notice && !error && lockoutSeconds === 0 ? (
                  <div className="mt-5 flex items-start gap-2.5 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2.5 text-sm font-medium text-emerald-800" role="status" aria-live="polite">
                    <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0" />
                    <span>{notice}</span>
                  </div>
                ) : lockoutSeconds > 0 ? (
                  <div className="mt-5 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-amber-950" role="alert" aria-live="assertive">
                    <div className="flex items-start gap-3">
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-amber-100 text-amber-700">
                        <Clock3 className="h-5 w-5" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-bold">Sign-in temporarily paused</p>
                        <p className="mt-1 text-xs leading-5 text-amber-800">For your security, please wait before trying again. Your account is not locked.</p>
                        <div className="mt-3 flex items-center justify-between text-[11px] font-bold text-amber-800">
                          <span>Security cooldown</span>
                          <span>{lockoutSeconds}s remaining</span>
                        </div>
                        <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-amber-200">
                          <div className="h-full rounded-full bg-amber-500 transition-all duration-1000" style={{ width: `${(lockoutSeconds / 60) * 100}%` }} />
                        </div>
                      </div>
                    </div>
                  </div>
                ) : error ? (
                  <div className="mt-5 flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 px-3 py-2.5 text-sm font-medium text-red-700" role="alert" aria-live="polite">
                    <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                    <span>{error}</span>
                  </div>
                ) : null}

                {failedAttempts > 0 && lockoutSeconds === 0 && (
                  <p className="mt-3 flex items-center justify-center gap-1.5 text-center text-[11px] font-semibold text-slate-500" aria-live="polite">
                    <ShieldCheck className="h-3.5 w-3.5 text-amber-500" />
                    {failedAttempts} incorrect {failedAttempts === 1 ? 'attempt' : 'attempts'} detected. Need help? Use “Forgot password?”.
                  </p>
                )}

                <form onSubmit={handleSubmit} className="mt-7 space-y-4">
                  <div>
                    <label htmlFor="login-email" className="mb-1.5 block text-xs font-semibold text-slate-700">Email Address</label>
                    <div className="relative">
                      <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                      <input
                        id="login-email"
                        type="email"
                        value={formData.email}
                        onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                        placeholder="Enter your email address"
                        autoComplete="email"
                        required
                        className="w-full rounded-xl border border-slate-200 bg-slate-50/80 py-3.5 pl-10 pr-4 text-sm text-slate-800 outline-none transition duration-200 placeholder:text-slate-400 focus:border-blue-400 focus:bg-white focus:ring-4 focus:ring-blue-100"
                      />
                    </div>
                  </div>

                  <div>
                    <label htmlFor="login-password" className="mb-1.5 block text-xs font-semibold text-slate-700">Password</label>
                    <div className="relative">
                      <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                      <input
                        id="login-password"
                        type={showPassword ? 'text' : 'password'}
                        value={formData.password}
                        onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                        placeholder="Enter your password"
                        autoComplete="current-password"
                        required
                        className="login-password-input w-full rounded-xl border border-slate-200 bg-slate-50/80 py-3.5 pl-10 pr-11 text-sm text-slate-800 outline-none transition duration-200 placeholder:text-slate-400 focus:border-blue-400 focus:bg-white focus:ring-4 focus:ring-blue-100"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword((value) => !value)}
                        className="absolute right-2.5 top-1/2 flex -translate-y-1/2 items-center gap-1.5 rounded-lg px-2 py-1.5 text-xs font-semibold text-slate-500 transition duration-200 hover:bg-slate-100 hover:text-slate-700"
                        aria-label={showPassword ? 'Hide password' : 'Show password'}
                        aria-pressed={showPassword}
                        title={showPassword ? 'Hide password' : 'Show password'}
                      >
                        {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                        <span>{showPassword ? 'Hide' : 'Show'}</span>
                      </button>
                    </div>
                  </div>

                  <div className="flex justify-end text-xs text-slate-600">
                    <Link to="/forgot-password" className="font-semibold text-blue-600 transition hover:text-blue-700">
                      Forgot password?
                    </Link>
                  </div>

                  <button
                    type="submit"
                    disabled={loading || lockoutSeconds > 0}
                    className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#0f6ae8] px-4 py-3.5 text-sm font-bold text-white shadow-[0_14px_28px_rgba(15,106,232,0.3)] transition duration-200 hover:bg-[#0d5bd2] hover:shadow-[0_16px_32px_rgba(15,106,232,0.38)] focus:outline-none focus:ring-4 focus:ring-blue-100 disabled:cursor-not-allowed disabled:opacity-70"
                  >
                    {loading ? <LoaderCircle className="h-4 w-4 animate-spin" /> : <LogIn className="h-4 w-4" />}
                    <span>{loading ? 'Verifying secure access...' : lockoutSeconds > 0 ? `Try again in ${lockoutSeconds}s` : 'Login'}</span>
                    {!loading && lockoutSeconds <= 0 && <ArrowRight className="h-4 w-4" />}
                  </button>
                </form>

                <p className="mt-5 text-center text-xs text-slate-500">
                  Need an account? <Link to="/contact?source=Login" className="font-semibold text-blue-600 transition hover:text-blue-700">{t('contactAdministrator')}</Link>
                </p>
              </div>
            </div>
          </main>
        </div>
      </div>
      <footer className="mx-auto flex max-w-6xl flex-wrap items-center justify-center gap-x-4 gap-y-2 px-4 py-5 text-[11px] text-slate-500 sm:justify-between">
        <span>© {new Date().getFullYear()} Bahir Dar University · BDU Smart Store Management System</span>
        <nav className="flex items-center gap-3" aria-label="Login support links">
          <Link to="/contact" className="hover:text-blue-700">Help</Link>
          <Link to="/contact" className="hover:text-blue-700">Contact</Link>
          <Link to="/contact" className="hover:text-blue-700">Privacy</Link>
        </nav>
      </footer>
    </div>
  );
};

export default Login;