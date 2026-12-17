import { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useContext } from 'react';
import { Logo, Button, Dropdown } from '@/components/ui';
import { useSchool } from '@/hooks/useSchool';
import { ThemeContext } from '@/context/ThemeContext';
import { ROUTES } from '@/utils/constants';
import { cn } from '@/utils/cn';

const NAV = [
  { label: 'Home', to: ROUTES.HOME },
  { label: 'About', to: ROUTES.ABOUT },
  { label: 'Courses', to: ROUTES.COURSES },
  { label: 'Services', to: ROUTES.SERVICES },
  { label: 'Work with us', to: ROUTES.CAREER_HOME },
  { label: 'Study Abroad', to: ROUTES.STUDY_ABROAD },
  { label: 'Contact', to: ROUTES.CONTACT },
];

const FALLBACK_NAME = 'Giskill';

const ThemeToggle = () => {
  const { resolved, toggle } = useContext(ThemeContext);
  const isDark = resolved === 'dark';

  return (
    <button
      type="button"
      onClick={toggle}
      aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
      className="inline-flex h-9 w-9 items-center justify-center rounded text-text-muted hover:bg-surface-muted hover:text-text"
    >
      {isDark ? (
        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="h-5 w-5">
          <circle cx="12" cy="12" r="4" />
          <path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M4.93 19.07l1.41-1.41M17.66 6.34l1.41-1.41" />
        </svg>
      ) : (
        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="h-5 w-5">
          <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />
        </svg>
      )}
    </button>
  );
};

export const PublicHeader = () => {
  const [open, setOpen] = useState(false);
  const navigate = useNavigate();
  const { school } = useSchool();

  const portalItems = [
    { label: 'Trainee', onClick: () => navigate(ROUTES.TRAINEE_LOGIN) },
    { label: 'Career portal', onClick: () => navigate(ROUTES.CAREER_HOME) },
    { label: 'Trainer', onClick: () => navigate(ROUTES.TEACHER_LOGIN) },
    { label: 'Admin', onClick: () => navigate(ROUTES.SCHOOL_LOGIN) },
  ];

  const brandName = school?.name || FALLBACK_NAME;

  return (
    <header className="sticky top-0 z-40 border-b border-border bg-surface/95 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <Link to={ROUTES.HOME} className="flex items-center gap-2">
          <Logo height={36} alt={brandName} />
          <span className="text-lg font-bold tracking-tight text-text">
            {brandName}
          </span>
        </Link>

        <nav className="hidden items-center gap-1 md:flex">
          {NAV.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.to === ROUTES.HOME}
              className={({ isActive }) =>
                cn(
                  'rounded px-3 py-2 text-sm font-medium transition-colors',
                  isActive ? 'text-accent' : 'text-text-muted hover:text-text',
                )
              }
            >
              {item.label}
            </NavLink>
          ))}
        </nav>

        <div className="hidden items-center gap-1 md:flex">
          <ThemeToggle />
          <Dropdown
            trigger={
              <Button variant="ghost" size="sm">
                Portal
                <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="ml-1 h-4 w-4">
                  <path d="m6 9 6 6 6-6" />
                </svg>
              </Button>
            }
            items={portalItems}
          />
          <Link to={ROUTES.APPLY}>
            <Button variant="accent" size="sm">Apply now</Button>
          </Link>
        </div>

        <button
          type="button"
          className="md:hidden rounded p-2 text-text hover:bg-surface-muted"
          onClick={() => setOpen((v) => !v)}
          aria-label="Toggle menu"
        >
          {open ? '✕' : '☰'}
        </button>
      </div>

      {open && (
        <div className="border-t border-border bg-surface md:hidden">
          <div className="flex flex-col gap-1 px-4 py-3">
            {NAV.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === ROUTES.HOME}
                onClick={() => setOpen(false)}
                className={({ isActive }) =>
                  cn(
                    'rounded px-3 py-2 text-sm font-medium',
                    isActive ? 'bg-surface-muted text-accent' : 'text-text',
                  )
                }
              >
                {item.label}
              </NavLink>
            ))}

            <div className="mt-2 border-t border-border pt-3">
              <p className="mb-2 px-3 text-xs font-semibold uppercase tracking-wide text-text-muted">
                Portal
              </p>
              {portalItems.map((item) => (
                <button
                  key={item.label}
                  type="button"
                  onClick={() => {
                    item.onClick();
                    setOpen(false);
                  }}
                  className="block w-full rounded px-3 py-2 text-left text-sm text-text hover:bg-surface-muted"
                >
                  {item.label}
                </button>
              ))}
            </div>

            <div className="mt-3 flex items-center justify-between gap-2 border-t border-border pt-3">
              <ThemeToggle />
              <Link to={ROUTES.APPLY} onClick={() => setOpen(false)} className="flex-1">
                <Button variant="accent" size="sm" className="w-full">Apply now</Button>
              </Link>
            </div>
          </div>
        </div>
      )}
    </header>
  );
};

export default PublicHeader;