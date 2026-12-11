import { useEffect, useState } from 'react';
import { BrowserRouter as Router, useLocation } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { DarkModeProvider } from './context/DarkModeContext';
import { SmartVoiceProvider } from './context/SmartVoiceContext';
import { LanguageProvider } from './context/LanguageContext';
import { SocketProvider } from './context/SocketContext';
import AppRoutes from './routes/AppRoutes';
import PasswordChangeModal from './components/PasswordChangeModal';
import LanguageSwitcher from './components/LanguageSwitcher';

function AppLanguageControl() {
  const { pathname } = useLocation();
  const publicHeaderPaths = ['/', '/about', '/features', '/how-it-works', '/contact'];

  if (publicHeaderPaths.includes(pathname)) return null;

  return (
    <LanguageSwitcher className="fixed bottom-5 left-3 z-[100] shadow-lg md:left-[17rem]" />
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