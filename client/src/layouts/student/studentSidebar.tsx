import { NavLink, Link } from 'react-router-dom';
import { useContext } from 'react';
import { AuthContext } from '@/context/AuthContext';
import { Logo } from '@/components/ui';
import { ROUTES } from '@/utils/constants';
import { cn } from '@/utils/cn';

const NAV_GROUPS = [
  {
    title: 'Overview',
    items: [
      { label: 'Dashboard', to: ROUTES.TRAINEE_DASHBOARD },
    ],
  },
  {
    title: 'Learning',
    items: [
      { label: 'My Courses', to: ROUTES.TRAINEE_COURSES },
      { label: 'Study Materials', to: ROUTES.TRAINEE_MATERIALS },
      { label: 'Progress', to: ROUTES.TRAINEE_PROGRESS },
      { label: 'Assignments & Quizzes', to: ROUTES.TRAINEE_WORK },
      { label: 'Live Sessions', to: ROUTES.TRAINEE_LIVE_SESSIONS },
      { label: 'Certificates', to: ROUTES.TRAINEE_CERTIFICATES },
    ],
  },
  {
    title: 'Account',
    items: [
      { label: 'Payments', to: ROUTES.TRAINEE_PAYMENTS },
      { label: 'Notifications', to: ROUTES.TRAINEE_NOTIFICATIONS },
      { label: 'Profile', to: ROUTES.TRAINEE_PROFILE },
    ],
  },
];

export default function StudentSidebar() {
  const { user } = useContext(AuthContext);

  if (!user) return null;

  return (
    <aside className="flex h-full w-64 flex-col border-r border-border bg-surface">
      <div className="flex h-16 shrink-0 items-center border-b border-border px-6">
        <Link to={ROUTES.TRAINEE_DASHBOARD} className="flex items-center gap-2">
          <Logo height={28} variant="auto" />
          <span className="text-sm font-bold text-text">Trainee Portal</span>
        </Link>
      </div>

      <div className="flex-1 overflow-y-auto py-4">
        {NAV_GROUPS.map((group) => (
          <div key={group.title} className="mb-6 px-4">
            <h3 className="mb-2 px-2 text-xs font-semibold uppercase tracking-wider text-text-muted">
              {group.title}
            </h3>
            <ul className="space-y-1">
              {group.items.map((item) => (
                <li key={item.label}>
                  <NavLink
                    to={item.to}
                    className={({ isActive }) =>
                      cn(
                        'block rounded-md px-3 py-2 text-sm font-medium transition-colors',
                        isActive
                          ? 'bg-accent/10 text-accent'
                          : 'text-text-muted hover:bg-surface-muted hover:text-text',
                      )
                    }
                  >
                    {item.label}
                  </NavLink>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </aside>
  );
}