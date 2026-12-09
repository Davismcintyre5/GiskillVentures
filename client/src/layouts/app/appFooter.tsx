import { useSchool } from '@/hooks/useSchool';

export default function AppFooter() {
  const { school } = useSchool();
  const year = new Date().getFullYear();

  return (
    <footer className="shrink-0 border-t border-border bg-surface px-6 py-3 text-center text-xs text-text-muted">
      © {year} {school?.name || 'GISKILL Ventures'}. All rights reserved. Internal use only.
    </footer>
  );
}