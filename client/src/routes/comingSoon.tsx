import { Link } from 'react-router-dom';
import { Button } from '@/components/ui';
import { ROUTES } from '@/utils/constants';

export interface ComingSoonProps {
  title?: string;
  description?: string;
  showBackHome?: boolean;
}

export const ComingSoon = ({
  title = 'Coming soon',
  description = 'This section is under construction. Check back shortly.',
  showBackHome = true,
}: ComingSoonProps) => {
  return (
    <div className="flex min-h-[60vh] flex-col items-center justify-center px-6 py-16 text-center">
      <h1 className="mb-2 text-2xl font-semibold text-text">{title}</h1>
      <p className="mb-6 max-w-md text-sm text-text-muted">{description}</p>
      {showBackHome && (
        <Link to={ROUTES.HOME}>
          <Button variant="primary" size="md">
            Back to home
          </Button>
        </Link>
      )}
    </div>
  );
};

export default ComingSoon;