import { useNavigate } from 'react-router-dom';
import { Button, Card } from '@/components/ui';
import { useSchool } from '@/hooks/useSchool';
import { formatMoney } from '@/utils/formatMoney';
import { ROUTES } from '@/utils/constants';

export default function ClientInfo() {
  const { school } = useSchool();
  const navigate = useNavigate();
  const packages = school?.sponsorPackages || [];
  const operations = school?.operations;

  if (!packages.length && !operations) return null;

  const openSponsorPage = (index: number) => {
    navigate(`${ROUTES.SPONSOR}?package=${encodeURIComponent(String(index))}`);
  };

  return (
    <section className="bg-surface-muted py-12 sm:py-16">
      <div className="mx-auto max-w-7xl space-y-12 px-4 sm:px-6 lg:px-8">
        {packages.length > 0 && (
          <div>
            <div className="mb-6">
              <h2 className="text-2xl font-bold text-text">Sponsor a Learner</h2>
              <p className="mt-1 text-sm text-text-muted">Support practical training and access to learning resources.</p>
            </div>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {packages.map((item, index) => (
                <Card key={item._id || `${item.title}-${index}`} className="p-6 transition hover:-translate-y-1 hover:border-accent/40 hover:shadow-lg">
                  <h3 className="text-lg font-bold text-text">{item.title}</h3>
                  <p className="mt-3 text-2xl font-bold text-accent">
                    {item.minimumContribution ? 'From ' : ''}
                    {formatMoney(item.amountCents, 'KES')}
                    {item.minimumContribution ? '+' : ''}
                  </p>
                  <p className="mt-2 text-sm text-text-muted">{item.description}</p>
                  <Button className="mt-5 w-full" onClick={() => openSponsorPage(index)}>
                    Sponsor this package
                  </Button>
                </Card>
              ))}
            </div>
          </div>
        )}

        {operations && (
          <div>
            <div className="mb-6">
              <h2 className="text-2xl font-bold text-text">Training & Learning Hubs</h2>
              <p className="mt-1 text-sm text-text-muted">
                Intake: {operations.intakeWindow} · Training launch: {operations.officialTrainingLaunch}
              </p>
            </div>
            <div className="grid gap-4 lg:grid-cols-3">
              <Card>
                <h3 className="font-semibold text-text">Schedule</h3>
                <p className="mt-2 whitespace-pre-line text-sm text-text-muted">{operations.schedule}</p>
              </Card>
              <Card>
                <h3 className="font-semibold text-text">Trainer Coverage</h3>
                <p className="mt-2 whitespace-pre-line text-sm text-text-muted">{operations.trainers}</p>
              </Card>
              <Card>
                <h3 className="font-semibold text-text">Equipment & Facilities</h3>
                <p className="mt-2 whitespace-pre-line text-sm text-text-muted">{operations.equipment}</p>
              </Card>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
