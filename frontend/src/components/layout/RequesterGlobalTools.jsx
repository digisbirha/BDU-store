import { useLocation } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import SmartOperationsLauncher from '../SmartOperationsLauncher';

export default function RequesterGlobalTools() {
  const { pathname } = useLocation();
  const { user } = useAuth();

  return (
    user?.role === 'requester' && pathname !== '/dashboard'
      ? <SmartOperationsLauncher key={user?._id || user?.id || user?.email} role="Requester" currentUser={user} />
      : null
  );
}
