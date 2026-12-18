import { Link, NavLink } from 'react-router-dom';
import { Logo } from '@/components/ui';
import { ROUTES } from '@/utils/constants';
import { cn } from '@/utils/cn';

const NAV_ITEMS = [
  { label: 'Dashboard', to: ROUTES.CAREER_DASHBOARD, end: true },
  { label: 'Opportunities', to: ROUTES.CAREER_OPPORTUNITIES, end: true },
  { label: 'My job bids', to: ROUTES.CAREER_BIDS, end: true },
  { label: 'Payouts', to: ROUTES.CAREER_PAYOUTS, end: true },
  { label: 'My Applications', to: ROUTES.CAREER_APPLICATIONS, end: false },
  { label: 'Profile', to: ROUTES.CAREER_PROFILE, end: true },
];

export default function CareerSidebar() {
  return (
    <aside className="flex h-full w-64 flex-col border-r border-border bg-surface">
      <div className="flex h-16 shrink-0 items-center border-b border-border px-6">
        <Link to={ROUTES.CAREER_DASHBOARD} className="flex items-center gap-2">
          <Logo height={28} variant="auto" />
          <span className="text-sm font-bold text-text">Career Portal</span>
        </Link>
      </div>
      <nav aria-label="Career portal" className="flex-1 py-4">
        <ul className="space-y-1 px-4">
          {NAV_ITEMS.map((item) => (
            <li key={item.to}>
              <NavLink
                to={item.to}
                end={item.end}
                className={({ isActive }) => cn(
                  'block rounded-md px-3 py-2 text-sm font-medium transition-colors',
                  isActive
                    ? 'bg-accent/10 text-accent'
                    : 'text-text-muted hover:bg-surface-muted hover:text-text',
                )}
              >
                {item.label}
              </NavLink>
            </li>
          ))}
        </ul>
      </nav>
      <div className="border-t border-border px-6 py-4">
        <Link to={ROUTES.CAREER_HOME} className="text-sm text-text-muted hover:text-text">
          View public page
        </Link>
      </div>
    </aside>
  );
}
