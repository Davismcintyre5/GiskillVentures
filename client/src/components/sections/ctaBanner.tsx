import { Link } from 'react-router-dom';
import { Button } from '@/components/ui';
import { useSchool } from '@/hooks/useSchool';
import { ROUTES } from '@/utils/constants';

export const CTABanner = () => {
  const { school } = useSchool();

  return (
    <section className="bg-accent py-16 text-accent-fg">
      <div className="mx-auto max-w-4xl px-4 text-center sm:px-6 lg:px-8">
        <h2 className="mb-4 text-3xl font-bold tracking-tight sm:text-4xl">
          Ready to start?
        </h2>
        <p className="mb-8 text-base text-accent-fg/90">
          Apply to {school?.name || 'us'} and join the next intake.
        </p>
        <Link to={ROUTES.APPLY}>
          <Button variant="primary" size="lg" className="bg-primary hover:opacity-90">
            Apply now
          </Button>
        </Link>
      </div>
    </section>
  );
};

export default CTABanner;