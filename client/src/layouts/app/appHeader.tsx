import { useContext, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AuthContext } from '@/context/AuthContext';
import { ThemeContext } from '@/context/ThemeContext';
import { Avatar, Dropdown } from '@/components/ui';
import NotificationBell from '@/components/sections/NotificationBell';
import { ROUTES } from '@/utils/constants';

interface AppHeaderProps {
  onMenuClick: () => void;
}

const DATE_FORMATTER = new Intl.DateTimeFormat(undefined, {
  weekday: 'long',
  month: 'short',
  day: 'numeric',
  year: 'numeric',
});
const TIME_FORMATTER = new Intl.DateTimeFormat(undefined, {
  hour: 'numeric',
  minute: '2-digit',
  second: '2-digit',
});

export default function AppHeader({ onMenuClick }: AppHeaderProps) {
  const { user, logout } = useContext(AuthContext);
  const { resolved, toggle } = useContext(ThemeContext);
  const navigate = useNavigate();
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const intervalId = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(intervalId);
  }, []);

  const date = DATE_FORMATTER.format(now);
  const time = TIME_FORMATTER.format(now);

  const handleLogout = async () => {
    await logout();
    navigate(ROUTES.SCHOOL_LOGIN);
  };

  const userMenu = [
    { label: 'Return to Home', onClick: () => navigate(ROUTES.HOME) },
    { label: 'Profile', onClick: () => navigate(ROUTES.SCHOOL_PROFILE) },
    { label: 'Logout', onClick: handleLogout, danger: true },
  ];

  return (
    <header className="flex h-16 shrink-0 items-center justify-between border-b border-border bg-surface px-4 md:px-6">
      <div className="flex min-w-0 flex-1 items-center gap-3">
        {/* Hamburger Button */}
        <button
          onClick={onMenuClick}
          className="rounded p-2 text-text-muted hover:bg-surface-muted hover:text-text md:hidden"
          aria-label="Open menu"
        >
          <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="h-5 w-5">
            <path strokeLinecap="round" strokeLinejoin="round" d="M3.75 6.75h16.5M3.75 12h16.5m-16.5 5.25H12" />
          </svg>
        </button>

        <div className="min-w-0">
          <p className="truncate text-xs font-semibold text-text sm:text-sm">
            Welcome, {user?.name || 'there'}
          </p>
          <p className="truncate text-[10px] text-text-muted sm:text-xs">
            <time dateTime={now.toISOString()}>{date} · {time}</time>
          </p>
        </div>
      </div>

      <div className="flex shrink-0 items-center gap-1 sm:gap-4">
        <NotificationBell endpoint="/school/notifications" />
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