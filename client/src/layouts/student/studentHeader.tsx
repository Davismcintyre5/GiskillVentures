import { useContext } from 'react';
import { useNavigate } from 'react-router-dom';
import { AuthContext } from '@/context/AuthContext';
import { ThemeContext } from '@/context/ThemeContext';
import { useSchool } from '@/hooks/useSchool';
import { Avatar, Dropdown } from '@/components/ui';
import NotificationBell from '@/components/sections/NotificationBell';
import { ROUTES } from '@/utils/constants';

interface StudentHeaderProps {
  onMenuClick: () => void;
}

export default function StudentHeader({ onMenuClick }: StudentHeaderProps) {
  const { user, logout } = useContext(AuthContext);
  const { resolved, toggle } = useContext(ThemeContext);
  const { school } = useSchool();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    navigate(ROUTES.TRAINEE_LOGIN);
  };

  const userMenu = [
    { label: 'Return to Home', onClick: () => navigate(ROUTES.HOME) },
    { label: 'Profile', onClick: () => navigate(ROUTES.TRAINEE_PROFILE) },
    { label: 'Logout', onClick: handleLogout, danger: true },
  ];

  return (
    <header className="flex h-16 shrink-0 items-center justify-between border-b border-border bg-surface px-4 md:px-6">
      <div className="flex items-center gap-3">
        <button
          onClick={onMenuClick}
          className="rounded p-2 text-text-muted hover:bg-surface-muted hover:text-text md:hidden"
          aria-label="Open menu"
        >
          <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="h-5 w-5">
            <path strokeLinecap="round" strokeLinejoin="round" d="M3.75 6.75h16.5M3.75 12h16.5m-16.5 5.25H12" />
          </svg>
        </button>
        
        <span className="text-sm font-medium text-text md:hidden">
          {school?.shortName || 'GSV'}
        </span>
      </div>

      <div className="flex items-center gap-4">
        <NotificationBell endpoint="/trainee/notifications" viewAllPath="/trainee/notifications" />
        <button
          onClick={toggle}
          className="rounded p-2 text-text-muted hover:bg-surface-muted hover:text-text"
          aria-label="Toggle theme"
        >
          {resolved === 'dark' ? '☀️' : '🌙'}
        </button>

        <Dropdown
          align="right"
          trigger={
            <button className="flex items-center gap-2 outline-none">
              <Avatar src={user?.avatarUrl} name={user?.name} size="sm" />
              <span className="hidden text-sm font-medium text-text md:block">
                {user?.name}
              </span>
            </button>
          }
          items={userMenu}
        />
      </div>
    </header>
  );
}