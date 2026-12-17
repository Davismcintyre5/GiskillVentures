import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Logo } from '@/components/ui';
import { useSchool } from '@/hooks/useSchool';
import { LegalModal } from '@/components/public/legalModal';
import { ROUTES } from '@/utils/constants';
import type { LegalType } from '@/types/public';

const FALLBACK_NAME = 'Giskill';

export const PublicFooter = () => {
  const { school } = useSchool();
  const [legalType, setLegalType] = useState<LegalType | null>(null);
  const year = new Date().getFullYear();

  const brandName = school?.name || FALLBACK_NAME;
  const socials = school?.socials || {};
  const socialEntries = [
    { key: 'facebook', label: 'Facebook', url: socials.facebook },
    { key: 'twitter', label: 'X / Twitter', url: socials.twitter },
    { key: 'instagram', label: 'Instagram', url: socials.instagram },
    { key: 'linkedin', label: 'LinkedIn', url: socials.linkedin },
    { key: 'youtube', label: 'YouTube', url: socials.youtube },
  ].flatMap((social) => {
    const url = social.url?.trim();
    return url ? [{ ...social, url }] : [];
  });

  const legalLinks: Array<{ type: LegalType; label: string }> = [
    { type: 'terms', label: 'Terms of Service' },
    { type: 'privacy', label: 'Privacy Policy' },
    { type: 'refund', label: 'Refund Policy' },
    { type: 'cookie', label: 'Cookie Policy' },
  ];

  return (
    <footer className="border-t border-border bg-surface-muted">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-4">
          {/* Column 1 — Brand */}
          <div>
            <Link to={ROUTES.HOME} className="inline-flex items-center gap-2">
              <Logo height={36} alt={brandName} />
              <span className="text-base font-bold tracking-tight text-text">
                {brandName}
              </span>
            </Link>
            {school?.tagline && (
              <p className="mt-3 max-w-xs text-sm text-text-muted">{school.tagline}</p>
            )}
            <ul className="mt-5 space-y-2 text-sm">
              <li>
                <Link to={ROUTES.ABOUT} className="text-text-muted hover:text-text">
                  About
                </Link>
              </li>
              <li>
                <Link to={ROUTES.VERIFY_CERTIFICATE} className="text-text-muted hover:text-text">
                  Verify Certificate
                </Link>
              </li>
              <li>
                <Link to={ROUTES.CAREER_HOME} className="text-text-muted hover:text-text">
                  Career
                </Link>
              </li>
            </ul>
          </div>

          {/* Column 2 — Explore */}
          <div>
            <h3 className="mb-3 text-xs font-semibold uppercase tracking-wide text-text">
              Explore
            </h3>
            <ul className="space-y-2 text-sm">
              <li>
                <Link to={ROUTES.HOME} className="text-text-muted hover:text-text">
                  Home
                </Link>
              </li>
              <li>
                <Link to={ROUTES.COURSES} className="text-text-muted hover:text-text">
                  Courses
                </Link>
              </li>
              <li>
                <Link to={ROUTES.SERVICES} className="text-text-muted hover:text-text">
                  Services
                </Link>
              </li>
              <li>
                <Link to={ROUTES.APPLY} className="text-text-muted hover:text-text">
                  Apply
                </Link>
              </li>
              <li>
                <Link to={ROUTES.CONTACT} className="text-text-muted hover:text-text">
                  Contact
                </Link>
              </li>
            </ul>
          </div>

          {/* Column 3 — Contact */}
          <div>
            <h3 className="mb-3 text-xs font-semibold uppercase tracking-wide text-text">
              Contact
            </h3>
            <ul className="space-y-2 break-words text-sm">
              <li>
                <Link to={ROUTES.CONTACT} className="font-medium text-accent hover:underline">
                  Contact us
                </Link>
              </li>
              {school?.email && (
                <li>
                  <a
                    href={`mailto:${school.email}`}
                    className="text-text-muted hover:text-text"
                  >
                    {school.email}
                  </a>
                </li>
              )}
              {school?.phone && (
                <li>
                  <a
                    href={`tel:${school.phone.replace(/\s+/g, '')}`}
                    className="text-text-muted hover:text-text"
                  >
                    {school.phone}
                  </a>
                </li>
              )}
              {school?.address && (
                <li className="text-text-muted">{school.address}</li>
              )}
              {school?.hubs && school.hubs.length > 0 && (
                <li className="pt-2">
                  <p className="mb-1 text-xs font-semibold uppercase tracking-wide text-text-muted">
                    Hubs
                  </p>
                  <ul className="space-y-1">
                    {school.hubs.map((hub, i) => (
                      <li key={i} className="text-sm text-text-muted">
                        {hub.name}
                      </li>
                    ))}
                  </ul>
                </li>
              )}
            </ul>
            {socialEntries.length > 0 && (
              <div className="mt-5">
                <h4 className="mb-2 text-xs font-semibold uppercase tracking-wide text-text-muted">
                  Follow us
                </h4>
                <div className="flex flex-wrap gap-2">
                  {socialEntries.map((social) => (
                    <a
                      key={social.key}
                      href={/^https?:\/\//i.test(social.url) ? social.url : `https://${social.url}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex min-h-9 items-center rounded-full border border-border px-3 py-1.5 text-xs font-medium text-text-muted transition-colors hover:border-accent hover:text-accent"
                    >
                      {social.label}
                    </a>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Column 4 — Legal */}
          <div>
            <h3 className="mb-3 text-xs font-semibold uppercase tracking-wide text-text">
              Legal
            </h3>
            <ul className="space-y-2 text-sm">
              {legalLinks.map((l) => (
                <li key={l.type}>
                  <button
                    type="button"
                    onClick={() => setLegalType(l.type)}
                    className="text-left text-text-muted hover:text-text"
                  >
                    {l.label}
                  </button>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="mt-10 flex flex-col items-start justify-between gap-3 border-t border-border pt-6 text-xs text-text-muted sm:flex-row sm:items-center">
          <p>
            © {year} {brandName}. All rights reserved.
          </p>
          <div className="flex flex-wrap gap-4">
            <span>Built with care in Kenya</span>
          </div>
        </div>
      </div>

      <LegalModal type={legalType} onClose={() => setLegalType(null)} />
    </footer>
  );
};

export default PublicFooter;