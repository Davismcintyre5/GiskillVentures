import { Link } from 'react-router-dom';
import { Button } from '@/components/ui';
import { ROUTES } from '@/utils/constants';

export default function NotFoundPage() {
  return (
    <section className="flex min-h-[60vh] flex-col items-center justify-center px-4 py-16 text-center">
      <p className="mb-2 text-6xl font-bold text-accent">404</p>
      <h1 className="mb-3 text-2xl font-semibold text-text">Page not found</h1>
      <p className="mb-8 max-w-md text-sm text-text-muted">
        The page you're looking for doesn't exist or has moved.
      </p>
      <Link to={ROUTES.HOME}>
        <Button variant="primary" size="md">Back to home</Button>
      </Link>
    </section>
  );
}