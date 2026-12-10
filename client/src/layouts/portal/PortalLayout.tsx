import { Link, Outlet } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import { Avatar } from '@/components/ui';
import { ROUTES } from '@/utils/constants';
import ResponsiveLayout from '@/layouts/responsiveLayout';

export default function PortalLayout() {
  const { user } = useAuth();
  const profileRoute = user?.role === 'trainee' ? ROUTES.TRAINEE_PROFILE : ROUTES.TEACHER_PROFILE;
  const portalName = user?.role === 'trainee' ? 'Trainee Portal' : 'Trainer Portal';

  return (
    <ResponsiveLayout>
      <div className="min-h-screen">
        <header className="flex items-center justify-between border-b border-border bg-surface px-4 py-3 sm:px-6">
          <span className="font-semibold text-text">{portalName}</span>
          <Link
            to={profileRoute}
            className="flex items-center gap-2 rounded px-2 py-1 text-sm font-medium text-text hover:bg-surface-muted"
          >
            <Avatar src={user?.avatarUrl} name={user?.name} size="sm" />
            <span>My Profile</span>
          </Link>
        </header>
        <main className="p-4 sm:p-6">
          <Outlet />
        </main>
      </div>
    </ResponsiveLayout>
  );
}
