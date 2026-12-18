import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  getCareerApplications,
  retryCareerApplicationPayment,
  verifyCareerApplicationPayment,
} from '@/api/career';
import { Alert, Badge, Button, Card, EmptyState, Spinner } from '@/components/ui';
import { QUERY_KEYS, ROUTES } from '@/utils/constants';
import { errorMessage } from '@/utils/errorMessage';

const formatAmount = (minor: number, currency: string) => new Intl.NumberFormat(undefined, {
  style: 'currency',
  currency,
}).format(minor / 100);

const statusVariant = (status: string) => {
  if (['accepted', 'shortlisted', 'submitted'].includes(status)) return 'success';
  if (status === 'rejected' || status === 'payment_failed') return 'danger';
  if (status === 'under_review' || status === 'payment_pending') return 'warning';
  return 'info';
};

export default function CareerApplicationsPage() {
  const queryClient = useQueryClient();
  const [error, setError] = useState<string | null>(null);
  const applicationsQuery = useQuery({
    queryKey: QUERY_KEYS.CAREER_APPLICATIONS_LIST,
    queryFn: () => getCareerApplications({ page: 1, limit: 100 }),
  });
  const retryMutation = useMutation({
    mutationFn: retryCareerApplicationPayment,
    onSuccess: ({ checkout }) => {
      setError(null);
      if (checkout.authorizationUrl) {
        window.location.assign(checkout.authorizationUrl);
        return;
      }
      void queryClient.invalidateQueries({ queryKey: QUERY_KEYS.CAREER_APPLICATIONS_LIST });
    },
    onError: (retryError) => {
      setError(errorMessage(retryError));
      void queryClient.invalidateQueries({ queryKey: QUERY_KEYS.CAREER_APPLICATIONS_LIST });
    },
  });
  const verifyMutation = useMutation({
    mutationFn: verifyCareerApplicationPayment,
    onSuccess: () => {
      setError(null);
      void queryClient.invalidateQueries({ queryKey: QUERY_KEYS.CAREER_APPLICATIONS_LIST });
    },
    onError: (verifyError) => setError(errorMessage(verifyError)),
  });

  if (applicationsQuery.isPending) {
    return <div className="flex justify-center py-16"><Spinner size="lg" /></div>;
  }
  if (applicationsQuery.isError) {
    return <Alert variant="danger" title="Could not load applications">{errorMessage(applicationsQuery.error)}</Alert>;
  }

  const applications = applicationsQuery.data.items;

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h1 className="text-2xl font-bold text-text">My Applications</h1>
          <p className="mt-1 text-sm text-text-muted">Review application, payment, and decision status.</p>
        </div>
        {applications.length === 0 && (
          <Link to={ROUTES.CAREER_NEW_APPLICATION}>
            <Button variant="accent">New application</Button>
          </Link>
        )}
      </div>

      {error && <Alert variant="danger" title="Could not start payment">{error}</Alert>}

      {applications.length === 0 ? (
        <Card className="p-6">
          <EmptyState
            title="No applications yet"
            description="Complete your profile and submit an application when you are ready."
            action={<Link to={ROUTES.CAREER_NEW_APPLICATION}><Button variant="primary">Start an application</Button></Link>}
          />
        </Card>
      ) : (
        <div className="space-y-4">
          {applications.some((application) => application.status === 'accepted') && (
            <Alert variant="success" title="Your application was accepted">
              You can now browse and bid on career opportunities.
              <Link to={ROUTES.CAREER_OPPORTUNITIES} className="ml-1 font-semibold underline">
                View opportunities
              </Link>
            </Alert>
          )}
          {applications.map((application) => (
            <Card key={application._id} className="p-5 sm:p-6">
              <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
                <div>
                  <p className="font-semibold text-text">{application.reference}</p>
                  <p className="mt-1 text-sm text-text-muted">
                    Submitted {new Date(application.createdAt).toLocaleDateString()}
                  </p>
                  <p className="mt-3 text-sm text-text">
                    Fee: {formatAmount(application.payment.amountMinor, application.payment.currency)}
                    <span className="text-text-muted"> · {application.payment.provider === 'mpesa' ? 'M-Pesa' : 'Paystack'}</span>
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <Badge variant={statusVariant(application.status)}>{application.status.replaceAll('_', ' ')}</Badge>
                  <Badge variant={application.payment.status === 'paid' ? 'success' : application.payment.status === 'failed' ? 'danger' : 'warning'}>
                    Payment {application.payment.status}
                  </Badge>
                </div>
              </div>
              {application.application.message && (
                <p className="mt-4 whitespace-pre-wrap border-t border-border pt-4 text-sm text-text-muted">
                  {application.application.message}
                </p>
              )}
              {application.payment.status === 'failed' && (
                <div className="mt-4 border-t border-border pt-4">
                  {application.payment.failureMessage && (
                    <p className="mb-3 text-sm text-danger">{application.payment.failureMessage}</p>
                  )}
                  <Button
                    type="button"
                    variant="primary"
                    loading={retryMutation.isPending && retryMutation.variables === application._id}
                    disabled={retryMutation.isPending}
                    onClick={() => {
                      setError(null);
                      retryMutation.mutate(application._id);
                    }}
                  >
                    Retry payment
                  </Button>
                </div>
              )}
              {application.payment.status === 'pending' && (
                <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4">
                  <p className="text-sm text-text-muted">
                    {application.payment.provider === 'mpesa'
                      ? 'Approve the M-Pesa prompt on your phone. This status updates after confirmation.'
                      : 'Complete Paystack checkout, then check the payment status here.'}
                  </p>
                  <Button
                    type="button"
                    variant="outline"
                    loading={verifyMutation.isPending}
                    disabled={verifyMutation.isPending}
                    onClick={() => verifyMutation.mutate(application.payment.reference)}
                  >
                    Check payment status
                  </Button>
                </div>
              )}
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
