import { Card, Badge, Button, Alert, Spinner } from '@/components/ui';
import { Link } from 'react-router-dom';
import { ROUTES } from '@/utils/constants';
import { useSchool } from '@/hooks/useSchool';
import { formatMoney } from '@/utils/formatMoney';

export default function StudyAbroadPage() {
  const { school, isLoading } = useSchool();
  const content = school?.studyAbroad;

  if (isLoading) {
    return <div className="flex justify-center py-20"><Spinner size="lg" /></div>;
  }

  return (
    <section className="bg-surface-muted">
      <div className="relative overflow-hidden bg-primary text-primary-fg">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_right,_rgba(255,255,255,0.18),_transparent_38%),radial-gradient(circle_at_bottom_left,_rgba(255,255,255,0.08),_transparent_32%)]" />
        <div className="relative mx-auto max-w-7xl px-4 py-16 sm:px-6 sm:py-20 lg:px-8">
          <div className="max-w-3xl">
            <Badge variant="info" className="border-primary-fg/20 bg-primary-fg/10 text-primary-fg">
              Study Abroad &amp; Visa Desk
            </Badge>
            <h1 className="mt-5 text-4xl font-bold leading-tight tracking-tight sm:text-5xl lg:text-6xl">
              {content?.heading || 'Your Pathway to Global Education'}
            </h1>
            <p className="mt-5 max-w-2xl text-base leading-7 text-primary-fg/75 sm:text-lg">
              {content?.introduction || 'Dedicated 1-on-1 consultations, university applications, SOP reviews, and visa filing for the UK, Canada, USA, Australia, Germany, and Europe.'}
            </p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <Link to={`${ROUTES.CONTACT}?source=study-abroad`} className="w-full sm:w-auto">
                <Button variant="accent" size="lg" className="w-full sm:w-auto">
                  Start your journey
                </Button>
              </Link>
              <button
                type="button"
                className="inline-flex h-11 items-center justify-center rounded-md border border-primary-fg/30 px-5 text-sm font-semibold text-primary-fg transition hover:bg-primary-fg/10"
                onClick={() => document.getElementById('study-abroad-services')?.scrollIntoView({ behavior: 'smooth' })}
              >
                Explore services
              </button>
            </div>
          </div>
        </div>
      </div>

      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8">
        <div id="study-abroad-services" className="mb-8 flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-sm font-semibold uppercase tracking-widest text-accent">Our support</p>
            <h2 className="mt-2 text-3xl font-bold tracking-tight text-text">Study abroad services</h2>
          </div>
          <p className="max-w-md text-sm leading-6 text-text-muted">
            Choose the level of guidance that fits your application and visa goals.
          </p>
        </div>

        <div className="grid gap-5 sm:grid-cols-2">
          {content?.packages.map((service, index) => {
            const minimum = formatMoney(service.minimumFeeCents, 'KES');
            const maximum = formatMoney(service.maximumFeeCents, 'KES');
            const price = service.minimumFeeCents === service.maximumFeeCents
              ? minimum
              : `${minimum} – ${maximum}`;

            return (
              <Card
                key={service._id || `${service.title}-${index}`}
                className="group relative overflow-hidden p-6 transition duration-200 hover:-translate-y-1 hover:border-accent/40 hover:shadow-lg sm:p-7"
              >
                <div className="absolute right-5 top-4 text-5xl font-bold leading-none text-surface-muted transition group-hover:text-accent/10">
                  {String(index + 1).padStart(2, '0')}
                </div>
                <div className="relative">
                  <div className="mb-5 flex h-10 w-10 items-center justify-center rounded-full bg-accent/10 text-sm font-bold text-accent">
                    {index + 1}
                  </div>
                  <h3 className="mb-3 pr-12 text-xl font-bold text-text">{service.title}</h3>
                  <p className="mb-6 min-h-12 text-sm leading-6 text-text-muted">{service.description}</p>
                  <div className="border-t border-border pt-5">
                    <p className="text-xs font-semibold uppercase tracking-wider text-text-muted">Starting from</p>
                    <p className="mt-1 text-2xl font-bold text-accent">{price}</p>
                    {service.paymentNote && (
                      <p className="mt-2 text-xs leading-5 text-text-muted">{service.paymentNote}</p>
                    )}
                  </div>
                </div>
              </Card>
            );
          })}
        </div>

        <div className="relative mt-12 overflow-hidden rounded-2xl bg-primary px-6 py-8 text-primary-fg shadow-lg sm:px-10 sm:py-10">
          <div className="absolute -right-20 -top-20 h-64 w-64 rounded-full border border-primary-fg/10" />
          <div className="absolute -bottom-28 right-24 h-52 w-52 rounded-full border border-primary-fg/10" />
          <div className="relative flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between">
            <div className="max-w-xl">
              <p className="text-sm font-semibold uppercase tracking-widest text-primary-fg/60">Ready when you are</p>
              <h2 className="mt-2 text-2xl font-bold sm:text-3xl">Start your study abroad journey</h2>
              <p className="mt-3 text-sm leading-6 text-primary-fg/75">
                Tell us about your study-abroad or visa goals. Our team will contact you.
              </p>
            </div>
            <Link to={`${ROUTES.CONTACT}?source=study-abroad`} className="shrink-0">
              <Button variant="accent" size="lg" className="w-full sm:w-auto">
                Contact us to start
              </Button>
            </Link>
          </div>
        </div>

        {content?.disclaimer && (
          <div className="mt-8">
            <Alert variant="warning" title="Compliance Disclaimer">{content.disclaimer}</Alert>
          </div>
        )}
      </div>
    </section>
  );
}