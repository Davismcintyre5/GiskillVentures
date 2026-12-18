import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  getCareerApplications,
  getCareerOpportunities,
  getCareerProfile,
  getMyCareerBids,
  getMyCareerPayouts,
} from '@/api/career';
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
  const acceptedApplication = applicationsQuery.data?.items.some(
    (application) => application.status === 'accepted' && application.payment.status === 'paid',
  ) ?? false;
  const opportunitiesQuery = useQuery({
    queryKey: [...QUERY_KEYS.CAREER_OPPORTUNITIES_LIST, 'dashboard'],
    queryFn: () => getCareerOpportunities({ page: 1, limit: 1 }),
    enabled: acceptedApplication,
  });
  const bidsQuery = useQuery({
    queryKey: [...QUERY_KEYS.CAREER_BIDS_LIST, 'dashboard'],
    queryFn: () => getMyCareerBids({ page: 1, limit: 100 }),
  });
  const payoutsQuery = useQuery({
    queryKey: [...QUERY_KEYS.CAREER_PAYOUTS_SUMMARY, 'dashboard'],
    queryFn: getMyCareerPayouts,
  });

  if (
    profileQuery.isPending
    || applicationsQuery.isPending
    || bidsQuery.isPending
    || payoutsQuery.isPending
    || (acceptedApplication && opportunitiesQuery.isPending)
  ) {
    return <div className="flex justify-center py-16"><Spinner size="lg" /></div>;
  }
  if (
    profileQuery.isError
    || applicationsQuery.isError
    || bidsQuery.isError
    || payoutsQuery.isError
    || (acceptedApplication && opportunitiesQuery.isError)
  ) {
    return <Alert variant="danger" title="Could not load your dashboard">
      {errorMessage(
        profileQuery.error
        || applicationsQuery.error
        || bidsQuery.error
        || payoutsQuery.error
        || opportunitiesQuery.error,
      )}
    </Alert>;
  }

  const profile = profileQuery.data;
  const applications = applicationsQuery.data.items;
  const latest = applications[0];
  const bids = bidsQuery.data.items;
  const payouts = payoutsQuery.data;
  const openOpportunityCount = acceptedApplication ? opportunitiesQuery.data?.meta.total || 0 : 0;
  const awardedCount = bids.filter((bid) => bid.status === 'awarded').length;
  const applicationStatus = latest?.status.replaceAll('_', ' ') || 'No application';
  const formatKes = (amount: number) => new Intl.NumberFormat('en-KE', {
    style: 'currency',
    currency: 'KES',
    maximumFractionDigits: 0,
  }).format(amount);

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h1 className="text-2xl font-bold text-text">Dashboard</h1>
          <p className="mt-1 text-sm text-text-muted">Welcome to your Career Portal.</p>
        </div>
        {acceptedApplication ? (
          <Link to={ROUTES.CAREER_OPPORTUNITIES}>
            <Button variant="accent">Browse opportunities</Button>
          </Link>
        ) : (
          <Link to={ROUTES.CAREER_APPLICATIONS}>
            <Button variant="accent">View application</Button>
          </Link>
        )}
      </div>

      {!profile.isComplete && (
        <Alert variant="warning" title="Complete your profile before applying">
          <p>These details are still needed: {profile.missingFields.join(', ')}.</p>
          <Link to={ROUTES.CAREER_PROFILE} className="mt-2 inline-block font-semibold underline">
            Complete profile
          </Link>
        </Alert>
      )}

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <Card className="p-5">
          <p className="text-sm text-text-muted">Application status</p>
          <p className="mt-2 text-2xl font-bold capitalize text-text">{applicationStatus}</p>
        </Card>
        <Card className="p-5">
          <p className="text-sm text-text-muted">Open opportunities</p>
          <p className="mt-2 text-3xl font-bold text-text">{openOpportunityCount}</p>
        </Card>
        <Card className="p-5">
          <p className="text-sm text-text-muted">Submitted bids</p>
          <p className="mt-2 text-3xl font-bold text-text">{bids.length}</p>
        </Card>
        <Card className="p-5">
          <p className="text-sm text-text-muted">Awarded jobs</p>
          <p className="mt-2 text-3xl font-bold text-text">{awardedCount}</p>
        </Card>
        <Card className="p-5">
          <p className="text-sm text-text-muted">Total earned</p>
          <p className="mt-2 text-3xl font-bold text-text">{formatKes(payouts.totals.earnedKes)}</p>
        </Card>
        <Card className="p-5">
          <p className="text-sm text-text-muted">Pending payout</p>
          <p className="mt-2 text-3xl font-bold text-text">{formatKes(payouts.totals.pendingKes)}</p>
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
            <Badge variant={latest.status === 'accepted' ? 'success' : latest.status === 'rejected' ? 'danger' : 'warning'}>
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
