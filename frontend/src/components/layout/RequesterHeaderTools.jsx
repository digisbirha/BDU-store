import { Bell, CalendarDays, CircleUserRound, ChevronDown } from 'lucide-react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';

export default function RequesterHeaderTools({ unreadCount = 0 }) {
  const location = useLocation();
  const navigate = useNavigate();
  const { user } = useAuth();
  const profilePhoto = localStorage.getItem('bdu-profile-photo') || '';
  const displayName = user?.name || 'Requester';
  const today = new Intl.DateTimeFormat('en', { day: 'numeric', month: 'short', year: 'numeric' }).format(new Date());

  if (location.pathname === '/dashboard') return null;

  return (
    <div className="requester-header-tools">
      <div className="requester-header-tools__date">
        <CalendarDays className="h-4 w-4" aria-hidden="true" />
        <strong>{today}</strong>
      </div>
      <button type="button" onClick={() => navigate('/notifications')} className="requester-header-tools__notification" aria-label="Open notifications">
        <Bell className="h-4 w-4" aria-hidden="true" />
        {unreadCount > 0 && <span>{unreadCount}</span>}
      </button>
      <button type="button" onClick={() => navigate('/profile')} className="requester-header-tools__profile" aria-label="Open profile">
        <span className="requester-header-tools__avatar">
          {profilePhoto ? <img src={profilePhoto} alt="" className="h-full w-full object-cover" /> : <CircleUserRound className="h-5 w-5 text-emerald-700" />}
        </span>
        <span className="requester-header-tools__identity"><small>Signed in</small><strong>{displayName}</strong></span>
        <ChevronDown className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
      </button>
    </div>
  );
}
