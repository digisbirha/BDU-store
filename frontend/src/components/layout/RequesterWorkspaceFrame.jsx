import { useEffect, useMemo, useState } from 'react';
import {
  Bell,
  CheckCircle2,
  ChevronRight,
  CircleUserRound,
  FileText,
  LayoutDashboard,
  LogOut,
  Menu,
  Package,
  Plus,
  UserRound,
  X,
} from 'lucide-react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import bduLogo from '../../assets/logo.png';

const navItems = [
  ['Dashboard', LayoutDashboard],
  ['New Request', Plus],
  ['My Requests', FileText],
  ['My Approvals', CheckCircle2],
  ['Items Catalog', Package],
  ['Profile', UserRound],
];

const navRoutes = {
  Dashboard: '/dashboard',
  'New Request': '/requests/create',
  'My Requests': '/requests/my-requests',
  'My Approvals': '/requests/my-approvals',
  'Items Catalog': '/items/catalog',
  Profile: '/profile',
  Notifications: '/notifications',
};

const pageTitles = {
  '/dashboard': 'Operations overview',
  '/requests/create': 'Create material request',
  '/requests/my-requests': 'My requests',
  '/requests/my-approvals': 'My approvals',
  '/items/catalog': 'Item catalog',
  '/profile': 'Profile settings',
  '/notifications': 'Notifications',
};

export default function RequesterWorkspaceFrame({ children }) {
  const navigate = useNavigate();
  const location = useLocation();
  const { user, logout } = useAuth();
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [profilePhoto, setProfilePhoto] = useState(
    () => localStorage.getItem('bdu-profile-photo') || '',
  );

  const currentTitle = pageTitles[location.pathname] || 'Workspace';

  const activeNav = useMemo(() => {
    if (location.pathname === '/dashboard') return 'Dashboard';
    if (location.pathname === '/requests/create') return 'New Request';
    if (location.pathname === '/requests/my-requests') return 'My Requests';
    if (location.pathname === '/requests/my-approvals') return 'My Approvals';
    if (location.pathname === '/items/catalog') return 'Items Catalog';
    if (location.pathname === '/profile') return 'Profile';
    if (location.pathname === '/notifications') return 'Notifications';
    return 'Dashboard';
  }, [location.pathname]);

  useEffect(() => {
    const syncProfilePhoto = () => {
      setProfilePhoto(localStorage.getItem('bdu-profile-photo') || '');
    };

    window.addEventListener('storage', syncProfilePhoto);
    return () => window.removeEventListener('storage', syncProfilePhoto);
  }, []);

  const selectNav = (label) => {
    setMobileNavOpen(false);
    setProfileOpen(false);

    if (label === 'Notifications') {
      navigate('/notifications');
      return;
    }

    if (navRoutes[label]) {
      navigate(navRoutes[label]);
    }
  };

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <div className="min-h-screen bg-slate-100 text-slate-800">
      <div className="flex min-h-screen">
        <aside className="hidden w-64 shrink-0 flex-col bg-[#102d25] text-white md:flex">
          <div className="flex items-center gap-3 border-b border-white/15 px-4 py-4">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-white p-1.5 shadow-sm">
              <img src={bduLogo} alt="BDU Logo" className="h-full w-full object-contain" />
            </div>
            <div>
              <p className="text-[10px] font-black uppercase tracking-[0.18em] text-emerald-200">BDU</p>
              <p className="text-[10px] text-emerald-100">Smart Store</p>
            </div>
          </div>

          <nav className="flex-1 space-y-1 px-2 py-5">
            {navItems.map(([label, Icon]) => (
              <button
                key={label}
                type="button"
                onClick={() => selectNav(label)}
                className={`flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left text-[11px] font-semibold transition ${
                  activeNav === label
                    ? 'bg-white/12 text-white shadow-[inset_0_0_0_1px_rgba(255,255,255,0.15)]'
                    : 'text-emerald-50 hover:bg-white/8'
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" />
                {label}
              </button>
            ))}

            <div className="my-5 border-t border-white/15" />

            <button
              type="button"
              onClick={() => selectNav('Notifications')}
              className={`flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left text-[11px] font-semibold transition ${
                activeNav === 'Notifications'
                  ? 'bg-white/12 text-white shadow-[inset_0_0_0_1px_rgba(255,255,255,0.15)]'
                  : 'text-emerald-50 hover:bg-white/8'
              }`}
            >
              <Bell className="h-4 w-4" />
              Notifications
            </button>
          </nav>

          <button
            type="button"
            onClick={handleLogout}
            className="mx-3 mb-5 flex items-center gap-3 border-t border-white/15 px-2 pt-5 text-[11px] font-semibold text-white hover:text-emerald-200"
          >
            <LogOut className="h-4 w-4" />
            Logout
          </button>
        </aside>

        {mobileNavOpen && (
          <div
            className="fixed inset-0 z-50 bg-slate-950/40 md:hidden"
            role="presentation"
            onClick={() => setMobileNavOpen(false)}
          >
            <aside
              className="h-full w-72 bg-[#102d25] p-4 text-white shadow-2xl"
              onClick={(event) => event.stopPropagation()}
            >
              <div className="flex items-center justify-between border-b border-white/15 pb-4">
                <span className="text-sm font-black">User navigation</span>
                <button
                  type="button"
                  onClick={() => setMobileNavOpen(false)}
                  className="rounded-lg p-2 hover:bg-white/10"
                  aria-label="Close navigation"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              <nav className="space-y-1 py-5">
                {navItems.map(([label, Icon]) => (
                  <button
                    key={label}
                    type="button"
                    onClick={() => selectNav(label)}
                    className={`flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left text-xs font-semibold ${
                      activeNav === label ? 'bg-white/12 text-white' : 'text-emerald-50 hover:bg-white/10'
                    }`}
                  >
                    <Icon className="h-4 w-4" />
                    {label}
                  </button>
                ))}

                <button
                  type="button"
                  onClick={() => selectNav('Notifications')}
                  className={`flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left text-xs font-semibold ${
                    activeNav === 'Notifications' ? 'bg-white/12 text-white' : 'text-emerald-50 hover:bg-white/10'
                  }`}
                >
                  <Bell className="h-4 w-4" />
                  Notifications
                </button>
              </nav>

              <button
                type="button"
                onClick={handleLogout}
                className="flex w-full items-center gap-3 border-t border-white/15 px-2 pt-4 text-xs font-semibold"
              >
                <LogOut className="h-4 w-4" />
                Logout
              </button>
            </aside>
          </div>
        )}

        <main className="min-w-0 flex-1">
          <header className="border-b border-slate-200 bg-white/95 backdrop-blur-sm">
            <div className="mx-auto flex max-w-[1280px] items-center justify-between gap-4 px-4 py-3 sm:px-6 lg:px-8">
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => setMobileNavOpen((value) => !value)}
                  className="rounded-xl p-2 text-slate-500 hover:bg-slate-100 md:hidden"
                  aria-label="Open navigation"
                >
                  <Menu className="h-5 w-5" />
                </button>

                <div className="flex items-center gap-2 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-[10px] font-bold uppercase tracking-[0.16em] text-emerald-700">
                  <span className="h-2 w-2 rounded-full bg-emerald-500" aria-hidden="true" />
                  Secure workspace
                </div>
              </div>

              <div className="hidden items-center gap-2 rounded-full border border-slate-200 bg-slate-50 px-3 py-1.5 text-[11px] text-slate-600 sm:flex">
                <span className="font-semibold text-slate-700">{currentTitle}</span>
              </div>

              <div className="flex items-center gap-2 sm:gap-3">
                <button
                  type="button"
                  onClick={() => navigate('/notifications')}
                  className="relative rounded-xl p-2 text-slate-500 hover:bg-slate-100"
                  aria-label="Open notifications"
                >
                  <Bell className="h-5 w-5" />
                </button>

                <div className="relative">
                  <button
                    type="button"
                    onClick={() => setProfileOpen((value) => !value)}
                    className="flex items-center gap-3 rounded-xl border border-slate-200 bg-white p-1.5 shadow-sm hover:border-emerald-300"
                    aria-label="Open profile menu"
                  >
                    <div className="flex h-9 w-9 items-center justify-center overflow-hidden rounded-full border border-emerald-200 bg-emerald-50">
                      {profilePhoto ? (
                        <img src={profilePhoto} alt="User profile" className="h-full w-full object-cover" />
                      ) : (
                        <CircleUserRound className="h-6 w-6 text-emerald-700" />
                      )}
                    </div>
                    <div className="hidden text-left sm:block">
                      <p className="text-[10px] font-black uppercase tracking-[0.12em] text-slate-500">Signed in</p>
                      <p className="text-xs font-extrabold text-slate-800">{user?.name || 'User'}</p>
                    </div>
                  </button>

                  {profileOpen && (
                    <div className="absolute right-0 top-14 z-30 w-56 rounded-2xl border border-slate-200 bg-white p-3 shadow-xl">
                      <div className="flex items-center gap-3 border-b border-slate-100 pb-3">
                        <div className="flex h-10 w-10 items-center justify-center overflow-hidden rounded-full border border-emerald-200 bg-emerald-50">
                          {profilePhoto ? (
                            <img src={profilePhoto} alt="User profile" className="h-full w-full object-cover" />
                          ) : (
                            <CircleUserRound className="h-6 w-6 text-emerald-700" />
                          )}
                        </div>
                        <div>
                          <p className="text-xs font-extrabold text-slate-900">{user?.name || 'User'}</p>
                          <p className="text-[10px] text-slate-500">Requester</p>
                        </div>
                      </div>

                      <div className="mt-3 space-y-1">
                        <button
                          type="button"
                          onClick={() => {
                            setProfileOpen(false);
                            navigate('/profile');
                          }}
                          className="flex w-full items-center justify-between rounded-xl px-2 py-2 text-left text-xs font-semibold text-slate-700 hover:bg-slate-100"
                        >
                          View profile
                          <ChevronRight className="h-3 w-3" />
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setProfileOpen(false);
                            navigate('/notifications');
                          }}
                          className="flex w-full items-center justify-between rounded-xl px-2 py-2 text-left text-xs font-semibold text-slate-700 hover:bg-slate-100"
                        >
                          Notifications
                          <Bell className="h-3 w-3" />
                        </button>
                        <button
                          type="button"
                          onClick={handleLogout}
                          className="flex w-full items-center justify-between rounded-xl px-2 py-2 text-left text-xs font-semibold text-rose-700 hover:bg-rose-50"
                        >
                          Logout
                          <LogOut className="h-3 w-3" />
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </header>

          <div className="mx-auto max-w-[1280px] flex-1 px-4 py-5 sm:px-6 lg:px-8">
            <div className="mb-5 overflow-hidden rounded-2xl border border-emerald-200 bg-gradient-to-r from-[#164b37] via-[#1a5a45] to-[#0e3b32] p-5 text-white shadow-lg">
              <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-emerald-200">BDU Smart Store</p>
                  <h1 className="mt-2 text-2xl font-black">{currentTitle}</h1>
                  <p className="mt-2 max-w-xl text-sm leading-6 text-emerald-50/80">
                    Keep requests moving with a clean, connected workflow for request creation, approvals, fulfilment, and follow-up.
                  </p>
                </div>

                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => navigate('/requests/create')}
                    className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#f6c453] px-4 py-3 text-xs font-extrabold text-[#26351b] hover:bg-[#ffd66f]"
                  >
                    <Plus className="h-4 w-4" />
                    New request
                  </button>
                </div>
              </div>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-1 shadow-sm">
              {children}
            </div>
          </div>

          <footer className="border-t border-slate-200 bg-white">
            <div className="mx-auto flex max-w-[1280px] flex-col gap-2 px-4 py-5 text-[11px] text-slate-500 sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8">
              <div>
                <span className="font-bold text-[#164b37]">BDU Smart Store</span>
                <span className="mx-2 text-slate-300">|</span>
                <span>User workspace</span>
              </div>

              <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                <span>Smart requests, clear approvals</span>
                <span className="hidden text-slate-300 sm:inline">|</span>
                <span>© {new Date().getFullYear()} Bahir Dar University</span>
              </div>
            </div>
          </footer>
        </main>
      </div>

    </div>
  );
}
