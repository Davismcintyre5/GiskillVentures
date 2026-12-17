import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { getCareerApplications, getCareerProfile } from '@/api/career';
import { Alert, Badge, Button, Card, Spinner } from '@/components/ui';
import { ROUTES, QUERY_KEYS } from '@/utils/constants';
import { errorMessage } from '@/utils/errorMessage';

export default function CareerDashboardPage() {
  const profileQuery = useQuery({
    queryKey: QUERY_KEYS.CAREER_PROFILE,
    queryFn: getCareerProfile,
  });
  const applicationsQuery = useQuery({
    queryKey: QUERY_KEYS.CAREER_APPLICATIONS_LIST,
    queryFn: () => getCareerApplications({ page: 1, limit: 100 }),
  });

  if (profileQuery.isPending || applicationsQuery.isPending) {
    return <div className="flex justify-center py-16"><Spinner size="lg" /></div>;
  }
  if (profileQuery.isError || applicationsQuery.isError) {
    return <Alert variant="danger" title="Could not load your dashboard">
      {errorMessage(profileQuery.error || applicationsQuery.error)}
    </Alert>;
  }

  const profile = profileQuery.data;
  const applications = applicationsQuery.data.items;
  const latest = applications[0];
  const paidCount = applications.filter((application) => application.payment.status === 'paid').length;

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h1 className="text-2xl font-bold text-text">Dashboard</h1>
          <p className="mt-1 text-sm text-text-muted">Welcome to your Career Portal.</p>
        </div>
        <Link to={ROUTES.CAREER_NEW_APPLICATION}>
          <Button variant="accent">Start an application</Button>
        </Link>
      </div>

      {!profile.isComplete && (
        <Alert variant="warning" title="Complete your profile before applying">
          <p>These details are still needed: {profile.missingFields.join(', ')}.</p>
          <Link to={ROUTES.CAREER_PROFILE} className="mt-2 inline-block font-semibold underline">
            Complete profile
          </Link>
        </Alert>
      )}

      <div className="grid gap-4 sm:grid-cols-2">
        <Card className="p-5">
          <p className="text-sm text-text-muted">Applications</p>
          <p className="mt-2 text-3xl font-bold text-text">{applications.length}</p>
        </Card>
        <Card className="p-5">
          <p className="text-sm text-text-muted">Paid applications</p>
          <p className="mt-2 text-3xl font-bold text-text">{paidCount}</p>
        </Card>
      </div>

      <Card className="p-6">
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-lg font-semibold text-text">Latest application</h2>
          <Link to={ROUTES.CAREER_APPLICATIONS} className="text-sm font-medium text-accent hover:underline">
            View all
          </Link>
        </div>
        {latest ? (
          <div className="mt-4 flex flex-col gap-3 border-t border-border pt-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="font-medium text-text">{latest.reference}</p>
              <p className="mt-1 text-sm text-text-muted">
                Created {new Date(latest.createdAt).toLocaleDateString()}
              </p>
            </div>
            <Badge variant={latest.payment.status === 'paid' ? 'success' : latest.payment.status === 'failed' ? 'danger' : 'warning'}>
              {latest.status.replaceAll('_', ' ')}
            </Badge>
          </div>
        ) : (
          <p className="mt-4 border-t border-border pt-4 text-sm text-text-muted">
            You have not submitted an application yet.
          </p>
        )}
      </Card>
    </div>
  );
}
