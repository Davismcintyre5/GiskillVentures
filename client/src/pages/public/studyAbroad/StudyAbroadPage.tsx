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
    <section className="bg-surface py-12 sm:py-16">
      <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
        
        <div className="mb-12 text-center">
          <Badge variant="accent" className="mb-4">Study Abroad & Visa Desk</Badge>
          <h1 className="mb-4 text-3xl font-bold tracking-tight text-text sm:text-4xl">
            {content?.heading || 'Your Pathway to Global Education'}
          </h1>
          <p className="mx-auto max-w-2xl text-base text-text-muted">
          {content?.introduction || 'Dedicated 1-on-1 consultations, university applications, SOP reviews, and visa filing for the UK, Canada, USA, Australia, Germany, and Europe.'}
          </p>
        </div>

        <div className="mb-12 grid gap-6 sm:grid-cols-2">
          {content?.packages.map((service, index) => {
            const minimum = formatMoney(service.minimumFeeCents, 'KES');
            const maximum = formatMoney(service.maximumFeeCents, 'KES');
            const price = service.minimumFeeCents === service.maximumFeeCents
              ? minimum
              : `${minimum} – ${maximum}`;

            return (
              <Card key={service._id || `${service.title}-${index}`}>
                <h2 className="mb-2 text-lg font-semibold text-text">{index + 1}. {service.title}</h2>
                <p className="mb-4 text-sm text-text-muted">{service.description}</p>
                <p className="text-lg font-bold text-accent">{price}</p>
                {service.paymentNote && <p className="mt-1 text-xs text-text-muted">{service.paymentNote}</p>}
              </Card>
            );
          })}
        </div>

        <div className="mb-12 rounded-lg border border-border bg-surface-muted p-6 sm:p-8">
          <h2 className="mb-4 text-xl font-bold text-text">{content?.portalTitle}</h2>
          <p className="mb-6 text-sm text-text-muted">
            {content?.portalDescription}
          </p>
          <Link to={ROUTES.CONTACT}>
            <Button variant="primary">Contact us to start</Button>
          </Link>
        </div>

        {content?.disclaimer && (
          <Alert variant="warning" title="Compliance Disclaimer">{content.disclaimer}</Alert>
        )}

      </div>
    </section>
  );
}