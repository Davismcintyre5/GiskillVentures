import { useSchool } from '@/hooks/useSchool';
import { Badge } from '@/components/ui';

export const About = () => {
  const { school } = useSchool();

  return (
    <section className="bg-surface-muted">
      <div className="relative overflow-hidden bg-primary text-primary-fg">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_right,_rgba(255,255,255,0.18),_transparent_38%),radial-gradient(circle_at_bottom_left,_rgba(255,255,255,0.08),_transparent_32%)]" />
        <div className="relative mx-auto max-w-7xl px-4 py-16 sm:px-6 sm:py-20 lg:px-8">
          <div className="max-w-3xl">
            <Badge variant="info" className="border-primary-fg/20 bg-primary-fg/10 text-primary-fg">
              About {school?.name || 'our institution'}
            </Badge>
            <h1 className="mt-5 text-4xl font-bold leading-tight tracking-tight sm:text-5xl lg:text-6xl">
              Building skills, opportunity, and brighter futures
            </h1>
            {school?.description && (
              <p className="mt-5 max-w-2xl text-base leading-7 text-primary-fg/75 sm:text-lg">
                {school.description}
              </p>
            )}
          </div>
        </div>
      </div>

      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8">
        <div className="grid gap-6 lg:grid-cols-3">
          {school?.mission && (
            <div className="rounded-xl border border-border bg-surface p-6 shadow-sm sm:p-8">
              <p className="text-sm font-semibold uppercase tracking-widest text-accent">Our Mission</p>
              <p className="mt-4 leading-7 text-text-muted">{school.mission}</p>
            </div>
          )}
          {school?.vision && (
            <div className="rounded-xl border border-border bg-surface p-6 shadow-sm sm:p-8">
              <p className="text-sm font-semibold uppercase tracking-widest text-accent">Our Vision</p>
              <p className="mt-4 leading-7 text-text-muted">{school.vision}</p>
            </div>
          )}
          {school?.address && (
            <div className="rounded-xl bg-primary p-6 text-primary-fg shadow-sm sm:p-8">
              <p className="text-sm font-semibold uppercase tracking-widest text-primary-fg/60">Location</p>
              <p className="mt-4 leading-7 text-primary-fg/90">{school.address}</p>
            </div>
          )}
        </div>
      </div>
    </section>
  );
};

export default About;