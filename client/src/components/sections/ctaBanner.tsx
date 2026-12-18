import { Link } from 'react-router-dom';
import { Button } from '@/components/ui';
import { useSchool } from '@/hooks/useSchool';
import { ROUTES } from '@/utils/constants';

export const CTABanner = () => {
  const { school } = useSchool();

  return (
    <section className="bg-surface px-4 pb-12 sm:px-6 sm:pb-16 lg:px-8">
      <div className="relative mx-auto max-w-7xl overflow-hidden rounded-2xl bg-primary px-6 py-10 text-primary-fg shadow-lg sm:px-10 sm:py-12">
        <div className="absolute -right-20 -top-20 h-64 w-64 rounded-full border border-primary-fg/10" />
        <div className="relative text-center">
          <p className="text-sm font-semibold uppercase tracking-widest text-primary-fg/60">Take the next step</p>
          <h2 className="mt-3 text-3xl font-bold tracking-tight sm:text-4xl">
            Ready to start?
          </h2>
          <p className="mx-auto mt-4 max-w-xl text-base text-primary-fg/75">
            Apply to {school?.name || 'us'} and join the next intake.
          </p>
          <Link to={ROUTES.APPLY}>
            <Button variant="accent" size="lg" className="mt-7">
              Apply now
            </Button>
          </Link>
        </div>
      </div>
    </section>
  );
};

export default CTABanner;