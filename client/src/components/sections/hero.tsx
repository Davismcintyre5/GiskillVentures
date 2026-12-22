import { Link } from 'react-router-dom';
import { Button } from '@/components/ui';
import { useSchool } from '@/hooks/useSchool';
import { ROUTES } from '@/utils/constants';

export const Hero = () => {
  const { school } = useSchool();

  return (
    <section className="relative overflow-hidden bg-primary text-primary-fg">
      {/* Subtle background glow */}
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,_var(--tw-gradient-stops))] from-accent/20 via-transparent to-transparent" />
      
      <div className="relative mx-auto max-w-7xl px-4 py-16 sm:px-6 sm:py-24 lg:px-8 lg:py-32">
        <div className="grid gap-12 lg:grid-cols-2 lg:items-center">
          
          {/* Left Column — Text & CTAs */}
          <div>
            {school?.tagline && (
              <p className="mb-4 text-xs font-bold uppercase tracking-widest text-accent sm:text-sm">
                {school.tagline}
              </p>
            )}
            <h1 className="mb-6 text-4xl font-bold leading-[1.1] tracking-tight sm:text-5xl lg:text-6xl">
              {school?.name || 'Welcome'}
            </h1>
            {school?.description && (
              <p className="mb-8 max-w-lg text-base text-primary-fg/80 sm:text-lg">
                {school.description}
              </p>
            )}
            <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
              <Link to={ROUTES.APPLY} className="w-full sm:w-auto">
                <Button variant="accent" size="lg" className="w-full sm:w-auto">
                  Apply now
                </Button>
              </Link>
              <Link to={ROUTES.COURSES} className="w-full sm:w-auto">
                <Button
                  variant="outline"
                  size="lg"
                  className="w-full border-primary-fg/30 text-primary-fg hover:bg-primary-fg/10 sm:w-auto"
                >
                  Browse courses
                </Button>
              </Link>
              <Link to={ROUTES.SERVICES} className="w-full sm:w-auto">
                <Button
                  variant="outline"
                  size="lg"
                  className="w-full border-primary-fg/30 text-primary-fg hover:bg-primary-fg/10 sm:w-auto"
                >
                  Hire our Services
                </Button>
              </Link>
              <Link to={ROUTES.CAREER_HOME} className="w-full sm:w-auto">
                <Button
                  variant="outline"
                  size="lg"
                  className="w-full border-primary-fg/30 text-primary-fg hover:bg-primary-fg/10 sm:w-auto"
                >
                  Work with Us
                </Button>
              </Link>
              <Link to={ROUTES.STUDY_ABROAD} className="w-full sm:w-auto">
                <Button
                  variant="outline"
                  size="lg"
                  className="w-full border-primary-fg/30 text-primary-fg hover:bg-primary-fg/10 sm:w-auto"
                >
                  Study Abroad
                </Button>
              </Link>
              <Link to={ROUTES.SPONSOR} className="w-full sm:w-auto">
                <Button
                  variant="outline"
                  size="lg"
                  className="w-full border-primary-fg/30 text-primary-fg hover:bg-primary-fg/10 sm:w-auto"
                >
                  Sponsor a Learner
                </Button>
              </Link>
            </div>
          </div>

          {/* Right Column — Visual/Stats Card */}
          <div className="relative hidden lg:block">
            <div className="absolute -inset-4 rounded-3xl bg-gradient-to-tr from-accent/20 to-transparent blur-2xl" />
            <div className="relative rounded-2xl border border-primary-fg/10 bg-surface/5 p-8 backdrop-blur-sm">
              <div className="mb-6 flex items-center gap-3">
                <div className="flex h-12 w-12 items-center justify-center rounded-full bg-accent text-accent-fg shadow-lg">
                  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="h-6 w-6">
                    <path d="M22 10v6M2 10l10-5 10 5-10 5z" />
                    <path d="M6 12v5c3 3 9 3 12 0v-5" />
                  </svg>
                </div>
                <div>
                  <p className="text-sm font-bold text-primary-fg">Certified Training</p>
                  <p className="text-xs text-primary-fg/60">Unlock global client work</p>
                </div>
              </div>

              <div className="space-y-4">
                <div className="flex items-center justify-between rounded-lg bg-surface/10 p-4">
                  <span className="text-sm text-primary-fg/80">7 Core Tracks</span>
                  <span className="font-mono text-sm font-bold text-accent">→</span>
                </div>
                <div className="flex items-center justify-between rounded-lg bg-surface/10 p-4">
                  <span className="text-sm text-primary-fg/80">50/50 Revenue Split</span>
                  <span className="font-mono text-sm font-bold text-accent">→</span>
                </div>
                <Link
                  to={ROUTES.STUDY_ABROAD}
                  className="flex items-center justify-between rounded-lg bg-surface/10 p-4 transition hover:bg-surface/15"
                >
                  <span className="text-sm text-primary-fg/80">Study Abroad Support</span>
                  <span className="font-mono text-sm font-bold text-accent">→</span>
                </Link>
              </div>
            </div>
          </div>

        </div>
      </div>
    </section>
  );
};

export default Hero;