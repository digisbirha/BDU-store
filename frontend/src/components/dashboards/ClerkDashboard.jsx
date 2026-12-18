import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import ClerkRecordRequestsShell from './ClerkRecordRequestsShell';
import ClerkDashboardHome from './ClerkDashboardHome';
import { openSmartChatWorkspace } from '../../utils/smartChat';

const modes = { 'Record Requests': 'requests', 'Stock Edit Approvals': 'adjustments', 'Issue Documents': 'issues', Transactions: 'transactions', 'Documents & Files': 'documents', Reports: 'reports', 'Request Tracking': 'tracking', 'Material Returns': 'returns', 'Request History': 'history', 'Users Directory': 'users', Profile: 'profile', Settings: 'settings', Notifications: 'notifications' };

export default function ClerkDashboard() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [activeNav, setActiveNav] = useState('Dashboard');
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const displayName = user?.name || 'Clerk';
  const handleLogout = () => { logout(); navigate('/login'); };
  const handleNavigate = (destination) => {
    if (destination === 'Smart Chat') {
      openSmartChatWorkspace();
      return;
    }
    setActiveNav(destination);
  };
  if (activeNav !== 'Dashboard') return <ClerkRecordRequestsShell displayName={displayName} onNavigate={handleNavigate} onLogout={handleLogout} mode={modes[activeNav]} sidebarCollapsed={sidebarCollapsed} onToggleSidebar={() => setSidebarCollapsed((collapsed) => !collapsed)} />;
  return <ClerkDashboardHome displayName={displayName} onNavigate={handleNavigate} onLogout={handleLogout} sidebarCollapsed={sidebarCollapsed} onToggleSidebar={() => setSidebarCollapsed((collapsed) => !collapsed)} />;
}
