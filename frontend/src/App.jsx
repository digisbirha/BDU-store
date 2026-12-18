import { useEffect, useState } from 'react';
import { BrowserRouter as Router, useLocation } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { useAuth } from './hooks/useAuth';
import { DarkModeProvider } from './context/DarkModeContext';
import { SmartVoiceProvider } from './context/SmartVoiceContext';
import { LanguageProvider } from './context/LanguageContext';
import { SocketProvider } from './context/SocketContext';
import AppRoutes from './routes/AppRoutes';
import PasswordChangeModal from './components/PasswordChangeModal';
import LanguageSwitcher from './components/LanguageSwitcher';

function AppLanguageControl() {
  const { pathname } = useLocation();
  const { user } = useAuth();
  const publicHeaderPaths = ['/', '/about', '/features', '/how-it-works', '/contact'];
  const requesterHeaderPaths = [
    '/requests/create',
    '/requests/my-requests',
    '/profile',
    '/notifications',
    '/requests/my-approvals',
    '/items/catalog',
  ];
  const requesterDashboard = pathname === '/dashboard'
    && user?.role?.toLowerCase().trim() === 'requester';
  const adminDashboard = pathname === '/dashboard'
    && user?.role?.toLowerCase().trim() === 'admin';
  const propertyAdminDashboard = pathname === '/dashboard'
    && user?.role?.toLowerCase().trim() === 'property_admin';
  const clerkDashboard = pathname === '/dashboard'
    && user?.role?.toLowerCase().trim() === 'clerk';
  const storekeeperDashboard = pathname === '/dashboard'
    && user?.role?.toLowerCase().trim() === 'storekeeper';
  const headDashboard = pathname === '/dashboard'
    && ['head', 'head (approver)'].includes(user?.role?.toLowerCase().trim());

  if (publicHeaderPaths.includes(pathname) || requesterHeaderPaths.includes(pathname) || requesterDashboard || adminDashboard || propertyAdminDashboard || clerkDashboard || storekeeperDashboard || headDashboard) return null;

  return (
    <LanguageSwitcher
      variant="select"
      className="fixed bottom-5 left-3 z-[100] md:left-[17rem]"
    />
  );
}

export default function App() {
  const [passwordModalOpen, setPasswordModalOpen] = useState(false);

  useEffect(() => {
    const openPasswordModal = () => setPasswordModalOpen(true);
    window.addEventListener('bdu:open-password-change', openPasswordModal);
    return () => window.removeEventListener('bdu:open-password-change', openPasswordModal);
  }, []);

  return (
    <DarkModeProvider>
      <LanguageProvider>
        <SmartVoiceProvider>
          <AuthProvider>
            <SocketProvider>
              <Router>
                <AppRoutes />
                <AppLanguageControl />
              </Router>
              {passwordModalOpen && <PasswordChangeModal onClose={() => setPasswordModalOpen(false)} onSuccess={() => setPasswordModalOpen(false)} />}
            </SocketProvider>
          </AuthProvider>
        </SmartVoiceProvider>
      </LanguageProvider>
    </DarkModeProvider>
  );
}