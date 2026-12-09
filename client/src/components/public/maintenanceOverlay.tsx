import { useSchool } from '@/hooks/useSchool';
import { Logo } from '@/components/ui';

export interface MaintenanceOverlayProps {
  message?: string;
}

export const MaintenanceOverlay = ({ message }: MaintenanceOverlayProps) => {
  const { school } = useSchool();

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-surface px-6 py-12 text-center">
      <Logo height={48} className="mb-8" />
      <h1 className="mb-3 text-2xl font-semibold text-text">
        We'll be right back
      </h1>
      <p className="mb-2 max-w-md text-sm text-text-muted">
        {message || 'This service is temporarily unavailable while we make improvements.'}
      </p>
      <p className="mt-6 text-xs text-text-muted">
        Need help?{' '}
        {school?.email && (
          <a href={`mailto:${school.email}`} className="text-primary underline">
            {school.email}
          </a>
        )}
        {school?.email && school?.phone && ' · '}
        {school?.phone && (
          <a href={`tel:${school.phone.replace(/\s+/g, '')}`} className="text-primary underline">
            {school.phone}
          </a>
        )}
      </p>
    </div>
  );
};

export default MaintenanceOverlay;