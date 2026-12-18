import { useContext, useState } from 'react';
import { Link, Outlet, useNavigate } from 'react-router-dom';
import { Avatar, Button, Drawer, Dropdown } from '@/components/ui';
import NotificationBell from '@/components/sections/NotificationBell';
import { useAuth } from '@/hooks/useAuth';
import { ThemeContext } from '@/context/ThemeContext';
import ResponsiveLayout from '@/layouts/responsiveLayout';
import { ROUTES } from '@/utils/constants';
import CareerSidebar from './CareerSidebar';

export default function CareerLayout() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const { user, logout } = useAuth();
  const { resolved, toggle } = useContext(ThemeContext);
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    navigate(ROUTES.CAREER_LOGIN);
  };

  const userMenu = [
    { label: 'Return to Home', onClick: () => navigate(ROUTES.HOME) },
    { label: 'Profile', onClick: () => navigate(ROUTES.CAREER_PROFILE) },
    { label: 'Logout', onClick: handleLogout, danger: true },
  ];

  return (
    <ResponsiveLayout>
      <div className="flex h-screen overflow-hidden bg-surface">
        <div className="hidden md:flex">
          <CareerSidebar />
        </div>
        <Drawer open={mobileMenuOpen} onClose={() => setMobileMenuOpen(false)} side="left">
          <div className="h-full" onClick={() => setMobileMenuOpen(false)}>
            <CareerSidebar />
          </div>
        </Drawer>
        <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
          <header className="flex h-16 shrink-0 items-center justify-between border-b border-border bg-surface px-4 md:px-6">
            <div className="flex items-center gap-3">
              <Button
                type="button"
                variant="ghost"
                className="md:hidden"
                aria-label="Open portal navigation"
                onClick={() => setMobileMenuOpen(true)}
              >
                ☰
              </Button>
              <Link to={ROUTES.CAREER_DASHBOARD} className="text-sm font-semibold text-text md:hidden">
                Career Portal
              </Link>
            </div>
            <div className="ml-auto flex items-center gap-3">
              <NotificationBell endpoint="/career/notifications" />
              <button
                type="button"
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
                      {user?.name || 'Applicant'}
                    </span>
                  </button>
                }
                items={userMenu}
              />
            </div>
          </header>
          <main className="flex-1 overflow-y-auto bg-surface-muted p-4 md:p-6">
            <div className="mx-auto w-full max-w-6xl">
              <Outlet />
            </div>
          </main>
        </div>
      </div>
    </ResponsiveLayout>
  );
}
