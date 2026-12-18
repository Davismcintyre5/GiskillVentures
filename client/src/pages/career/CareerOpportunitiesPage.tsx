import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  getCareerApplications,
  getCareerOpportunities,
  getCareerProfile,
  submitCareerBid,
} from '@/api/career';
import { Alert, Badge, Button, Card, EmptyState, FormField, Spinner, Textarea } from '@/components/ui';
import { useToast } from '@/hooks/useToast';
import { errorMessage } from '@/utils/errorMessage';
import { QUERY_KEYS, ROUTES } from '@/utils/constants';
import type { CareerBidStatus } from '@/types/career';

const formatKes = (amount: number) => new Intl.NumberFormat('en-KE', {
  style: 'currency',
  currency: 'KES',
  maximumFractionDigits: 0,
}).format(amount);

const statusLabel = (status: CareerBidStatus) => status.replaceAll('_', ' ');

export default function CareerOpportunitiesPage() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [activeOpportunity, setActiveOpportunity] = useState<string | null>(null);
  const [proposal, setProposal] = useState('');
  const [page, setPage] = useState(1);
  const applicationsQuery = useQuery({
    queryKey: QUERY_KEYS.CAREER_APPLICATIONS_LIST,
    queryFn: () => getCareerApplications({ page: 1, limit: 100 }),
  });
  const acceptedApplication = applicationsQuery.data?.items.some(
    (application) => application.status === 'accepted' && application.payment.status === 'paid',
  ) ?? false;
  const opportunitiesQuery = useQuery({
    queryKey: [...QUERY_KEYS.CAREER_OPPORTUNITIES_LIST, page],
    queryFn: () => getCareerOpportunities({ page, limit: 20 }),
    enabled: acceptedApplication,
  });
  const profileQuery = useQuery({
    queryKey: QUERY_KEYS.CAREER_PROFILE,
    queryFn: getCareerProfile,
  });
  const bidMutation = useMutation({
    mutationFn: ({ requestId, message }: { requestId: string; message: string }) =>
      submitCareerBid(requestId, message),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: QUERY_KEYS.CAREER_OPPORTUNITIES_LIST }),
        queryClient.invalidateQueries({ queryKey: QUERY_KEYS.CAREER_BIDS_LIST }),
      ]);
      setActiveOpportunity(null);
      setProposal('');
      toast({ title: 'Your bid was submitted', variant: 'success' });
    },
    onError: (error: unknown) =>
      toast({ title: 'Could not submit your bid', message: errorMessage(error), variant: 'danger' }),
  });

  if (applicationsQuery.isPending || profileQuery.isPending) {
    return <div className="flex justify-center py-16"><Spinner size="lg" /></div>;
  }
  if (applicationsQuery.isError || profileQuery.isError) {
    return <Alert variant="danger" title="Could not load career opportunities">
      {errorMessage(applicationsQuery.error || profileQuery.error)}
    </Alert>;
  }

  if (!acceptedApplication) {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-text">Career opportunities</h1>
          <p className="mt-1 text-sm text-text-muted">
            Opportunities are available only after your career application is accepted.
          </p>
        </div>
        <Alert variant="warning" title="Application approval required">
          Submit one career application and wait for an admin to accept it before browsing opportunities.
          <Link to={ROUTES.CAREER_APPLICATIONS} className="ml-1 font-semibold underline">
            View my applications
          </Link>
        </Alert>
      </div>
    );
  }

  if (opportunitiesQuery.isPending) {
    return <div className="flex justify-center py-16"><Spinner size="lg" /></div>;
  }
  if (opportunitiesQuery.isError) {
    return <Alert variant="danger" title="Could not load career opportunities">
      {errorMessage(opportunitiesQuery.error)}
    </Alert>;
  }

  const opportunities = opportunitiesQuery.data.items;
  const meta = opportunitiesQuery.data.meta;
  const profile = profileQuery.data;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-text">Career opportunities</h1>
        <p className="mt-1 text-sm text-text-muted">
          Review available services and submit a proposal using your career profile.
        </p>
      </div>

      {!profile.isComplete && (
        <Alert variant="warning" title="Complete your profile before bidding">
          <p>Update these items first: {profile.missingFields.join(', ')}.</p>
          <Link to={ROUTES.CAREER_PROFILE} className="mt-2 inline-block font-semibold underline">
            Go to profile
          </Link>
        </Alert>
      )}

      {opportunities.length === 0 ? (
        <Card className="p-6">
          <EmptyState
            title="No opportunities are open right now"
            description="Check back later. Published service requests will appear here when they are available for bids."
          />
        </Card>
      ) : (
        <div className="space-y-4">
          {opportunities.map((opportunity) => (
            <Card key={opportunity._id} className="space-y-4 p-5 sm:p-6">
              <div className="flex flex-col justify-between gap-4 sm:flex-row">
                <div>
                  <p className="text-xs text-text-muted">
                    Posted {new Date(opportunity.createdAt).toLocaleDateString()}
                  </p>
                  <h2 className="mt-1 text-lg font-semibold text-text">{opportunity.serviceName}</h2>
                </div>
                <div className="sm:text-right">
                  <p className="text-xs text-text-muted">Price</p>
                  <p className="text-xl font-bold text-accent">{formatKes(opportunity.payoutAmountKes)}</p>
                </div>
              </div>

              <p className="whitespace-pre-line text-sm text-text-muted">
                {opportunity.details || 'No additional work details were provided.'}
              </p>
              <p className="text-xs text-text-muted">
                Customer contact information and attachments are not shown.
              </p>

              {opportunity.myBidStatus ? (
                <div className="flex items-center justify-between gap-3 border-t border-border pt-4">
                  <p className="text-sm text-text-muted">You have already bid on this opportunity.</p>
                  <Badge variant={opportunity.myBidStatus === 'not_selected' ? 'danger' : 'info'}>
                    {statusLabel(opportunity.myBidStatus)}
                  </Badge>
                </div>
              ) : activeOpportunity === opportunity._id ? (
                <form
                  className="space-y-3 border-t border-border pt-4"
                  onSubmit={(event) => {
                    event.preventDefault();
                    if (proposal.trim().length < 20) {
                      toast({ title: 'Your proposal must be at least 20 characters', variant: 'danger' });
                      return;
                    }
                    bidMutation.mutate({ requestId: opportunity._id, message: proposal.trim() });
                  }}
                >
                  <FormField label="Your proposal">
                    <p className="mb-2 text-sm text-text-muted">
                      Your career profile is included automatically. Explain why you are a good fit for this work.
                    </p>
                    <Textarea
                      rows={5}
                      required
                      minLength={20}
                      maxLength={4000}
                      value={proposal}
                      onChange={(event) => setProposal(event.target.value)}
                      placeholder="Describe your relevant experience and how you would approach this work."
                    />
                  </FormField>
                  <div className="flex flex-wrap justify-end gap-2">
                    <Button
                      type="button"
                      variant="outline"
                      disabled={bidMutation.isPending}
                      onClick={() => {
                        setActiveOpportunity(null);
                        setProposal('');
                      }}
                    >
                      Cancel
                    </Button>
                    <Button type="submit" loading={bidMutation.isPending}>
                      Submit bid
                    </Button>
                  </div>
                </form>
              ) : (
                <div className="flex justify-end border-t border-border pt-4">
                  <Button
                    disabled={!profile.isComplete}
                    onClick={() => {
                      setProposal('');
                      setActiveOpportunity(opportunity._id);
                    }}
                  >
                    Submit a bid
                  </Button>
                </div>
              )}
            </Card>
          ))}
        </div>
      )}

      {meta.totalPages > 1 && (
        <div className="flex items-center justify-between">
          <p className="text-sm text-text-muted">Page {meta.page} of {meta.totalPages} · {meta.total} opportunities</p>
          <div className="flex gap-2">
            <Button variant="outline" disabled={!meta.hasPrev} onClick={() => setPage((current) => current - 1)}>
              Previous
            </Button>
            <Button variant="outline" disabled={!meta.hasNext} onClick={() => setPage((current) => current + 1)}>
              Next
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
