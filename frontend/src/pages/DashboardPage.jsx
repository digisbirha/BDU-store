import { useNavigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import RequesterDashboard from '../components/dashboards/RequesterDashboard';
import HeadDashboard from '../components/dashboards/HeadDashboard';
import PropertyAdminDashboard from '../components/dashboards/PropertyAdminDashboard';
import StorekeeperDashboard from '../components/storekeeper/StorekeeperDashboard';
import ClerkDashboard from '../components/dashboards/ClerkDashboard';
import AdminWorkspace from '../components/dashboards/AdminWorkspace';
import SmartOperationsLauncher from '../components/SmartOperationsLauncher';

export default function DashboardPage() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const role = user?.role?.toLowerCase().trim();
  const handleLogout = async () => {
    await logout();
    navigate('/login', { replace: true });
  };

  let dashboardView = null;
  const assistantRole = role === 'head (approver)' ? 'Head' : role === 'property_admin' || role === 'property administrator' ? 'Property Administrator' : role === 'store keeper' ? 'Storekeeper' : role ? role.charAt(0).toUpperCase() + role.slice(1) : '';

  if (role === 'requester') dashboardView = <RequesterDashboard />;
  if (role === 'head' || role === 'head (approver)') dashboardView = <HeadDashboard />;
  if (role === 'property_admin' || role === 'property administrator') dashboardView = <PropertyAdminDashboard />;
  if (role === 'storekeeper' || role === 'store keeper') dashboardView = <StorekeeperDashboard />;
  if (role === 'clerk') dashboardView = <div className="clerk-dashboard-page"><ClerkDashboard /></div>;
  if (role === 'admin') dashboardView = <AdminWorkspace />;
  if (dashboardView) return <>
    <SmartOperationsLauncher key={`${assistantRole}-${user?._id || user?.id || ''}`} role={assistantRole} currentUser={user} />
    {dashboardView}
  </>;

  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-50 p-6">
      <section className="rounded-xl border border-slate-200 bg-white p-8 text-center shadow-sm">
        <h1 className="text-lg font-bold text-slate-900">Dashboard unavailable</h1>
        <p className="mt-2 text-sm text-slate-500">Your account does not have a recognized dashboard role.</p>
        <button type="button" onClick={handleLogout} className="mt-5 rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white">Return to login</button>
      </section>
    </main>
  );
}
