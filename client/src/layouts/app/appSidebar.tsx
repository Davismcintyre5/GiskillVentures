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
      { label: 'Dashboard', to: ROUTES.SCHOOL_DASHBOARD, roles: ['super_admin', 'admin', 'accountant'] },
    ],
  },
  {
    title: 'Academics',
    items: [
      { label: 'Courses', to: ROUTES.SCHOOL_COURSES, roles: ['super_admin', 'admin'] },
      { label: 'Trainees', to: ROUTES.SCHOOL_TRAINEES, roles: ['super_admin', 'admin'] },
      { label: 'Applicants', to: ROUTES.SCHOOL_APPLICANTS, roles: ['super_admin', 'admin'] },
      { label: 'Assessments', to: ROUTES.SCHOOL_ASSESSMENTS, roles: ['super_admin', 'admin'] },
      { label: 'Certificates', to: ROUTES.SCHOOL_CERTIFICATES, roles: ['super_admin', 'admin'] },
      { label: 'Study Abroad', to: ROUTES.SCHOOL_STUDY_ABROAD_MESSAGES, roles: ['super_admin', 'admin'] },
    ],
  },
  {
    title: 'Finance',
    items: [
      { label: 'Fees & Payments', to: ROUTES.SCHOOL_FEES, roles: ['super_admin', 'admin', 'accountant'] },
      { label: 'Payment Methods', to: ROUTES.SCHOOL_PAYMENT_METHODS, roles: ['super_admin', 'admin', 'accountant'] },
      { label: 'Sponsorships', to: ROUTES.SCHOOL_SPONSORSHIPS, roles: ['super_admin', 'admin'] },
    ],
  },
  {
    title: 'Services',
    items: [
      { label: 'Service Catalog', to: ROUTES.SCHOOL_SERVICES, roles: ['super_admin', 'admin'] },
      { label: 'Service Requests', to: ROUTES.SCHOOL_SERVICE_REQUESTS, roles: ['super_admin', 'admin'] },
      { label: 'Earnings', to: ROUTES.SCHOOL_SERVICE_EARNINGS, roles: ['super_admin', 'admin'] },
    ],
  },
  {
    title: 'Career',
    items: [
      { label: 'Career Management', to: ROUTES.SCHOOL_CAREER_REQUESTS, roles: ['super_admin', 'admin'] },
      { label: 'Bids', to: ROUTES.SCHOOL_CAREER_BIDS, roles: ['super_admin', 'admin'] },
    ],
  },
  {
    title: 'System',
    items: [
      { label: 'Staff', to: ROUTES.SCHOOL_STAFF, roles: ['super_admin', 'admin'] },
      { label: 'Settings', to: ROUTES.SCHOOL_SETTINGS, roles: ['super_admin', 'admin'] },
      { label: 'Website Content', to: ROUTES.SCHOOL_WEBSITE, roles: ['super_admin', 'admin'] },
      { label: 'Legal', to: ROUTES.SCHOOL_LEGAL, roles: ['super_admin', 'admin'] },
      { label: 'Backups', to: ROUTES.SCHOOL_BACKUP, roles: ['super_admin'] },
      { label: 'Analytics', to: ROUTES.SCHOOL_ANALYTICS, roles: ['super_admin', 'admin'] },
    ],
  },
];

export default function AppSidebar() {
  const { user } = useContext(AuthContext);

  if (!user) return null;

  return (
    <aside className="flex h-full w-64 flex-col border-r border-border bg-surface">
      <div className="flex h-16 shrink-0 items-center border-b border-border px-6">
        <Link to={ROUTES.SCHOOL_DASHBOARD} className="flex items-center gap-2">
          <Logo height={28} variant="auto" />
          <span className="text-sm font-bold text-text">Admin Portal</span>
        </Link>
      </div>

      <div className="flex-1 overflow-y-auto py-4">
        {NAV_GROUPS.map((group) => {
          const visibleItems = group.items.filter((item) => item.roles.includes(user.role));

          if (visibleItems.length === 0) return null;

          return (
            <div key={group.title} className="mb-6 px-4">
              <h3 className="mb-2 px-2 text-xs font-semibold uppercase tracking-wider text-text-muted">
                {group.title}
              </h3>
              <ul className="space-y-1">
                {visibleItems.map((item) => (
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
          );
        })}
      </div>
    </aside>
  );
}