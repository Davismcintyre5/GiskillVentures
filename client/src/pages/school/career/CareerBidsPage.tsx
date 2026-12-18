import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  awardCareerBid,
  completeCareerOpportunity,
  listCareerBids,
  listCareerPayouts,
  listCareerServiceRequests,
  markCareerPayoutPaid,
  updateCareerBidStatus,
  updateCareerListing,
} from '@/api/school/career';
import {
  Alert,
  Avatar,
  Badge,
  Button,
  Card,
  EmptyState,
  Input,
  Select,
  Spinner,
  Tabs,
} from '@/components/ui';
import { useToast } from '@/hooks/useToast';
import { errorMessage } from '@/utils/errorMessage';
import { QUERY_KEYS } from '@/utils/constants';
import type { CareerAdminBid } from '@/types/career';

type AdminTab = 'opportunities' | 'bids' | 'payouts';
type ReviewStatus = 'under_review' | 'shortlisted' | 'not_selected';

const label = (value: string) => value.replaceAll('_', ' ');
const formatKes = (amount: number) => new Intl.NumberFormat('en-KE', {
  style: 'currency',
  currency: 'KES',
  maximumFractionDigits: 0,
}).format(amount);
const formatPaidAmount = (amountMinor: number, currency: string) =>
  new Intl.NumberFormat('en-KE', { style: 'currency', currency }).format(amountMinor / 100);
const safeExternalUrl = (value: string) => {
  try {
    const url = new URL(value);
    return ['http:', 'https:'].includes(url.protocol) ? url.href : null;
  } catch {
    return null;
  }
};

const Pager = ({
  page,
  totalPages,
  total,
  onPageChange,
}: {
  page: number;
  totalPages: number;
  total: number;
  onPageChange: (page: number) => void;
}) => (
  <div className="flex items-center justify-between">
    <p className="text-sm text-text-muted">Page {page} of {totalPages} · {total} items</p>
    <div className="flex gap-2">
      <Button variant="outline" disabled={page <= 1} onClick={() => onPageChange(page - 1)}>Previous</Button>
      <Button variant="outline" disabled={page >= totalPages} onClick={() => onPageChange(page + 1)}>Next</Button>
    </div>
  </div>
);

export default function CareerBidsPage() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [tab, setTab] = useState<AdminTab>('opportunities');
  const [opportunitiesPage, setOpportunitiesPage] = useState(1);
  const [bidsPage, setBidsPage] = useState(1);
  const [reviewStatuses, setReviewStatuses] = useState<Record<string, ReviewStatus>>({});
  const [paymentReferences, setPaymentReferences] = useState<Record<string, string>>({});
  const opportunitiesQuery = useQuery({
    queryKey: [...QUERY_KEYS.CAREER_OPPORTUNITIES_LIST, 'admin', opportunitiesPage],
    queryFn: () => listCareerServiceRequests({ page: opportunitiesPage, limit: 20 }),
  });
  const bidsQuery = useQuery({
    queryKey: [...QUERY_KEYS.CAREER_BIDS_LIST, 'admin', bidsPage],
    queryFn: () => listCareerBids({ page: bidsPage, limit: 20 }),
  });
  const payoutsQuery = useQuery({
    queryKey: [...QUERY_KEYS.CAREER_PAYOUTS_SUMMARY, 'admin'],
    queryFn: listCareerPayouts,
    enabled: tab === 'payouts',
  });

  const refresh = async () => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: [...QUERY_KEYS.CAREER_OPPORTUNITIES_LIST, 'admin'] }),
      queryClient.invalidateQueries({ queryKey: [...QUERY_KEYS.CAREER_BIDS_LIST, 'admin'] }),
      queryClient.invalidateQueries({ queryKey: [...QUERY_KEYS.CAREER_PAYOUTS_SUMMARY, 'admin'] }),
    ]);
  };
  const listingMutation = useMutation({
    mutationFn: ({ id, action }: { id: string; action: 'publish' | 'close' }) => updateCareerListing(id, action),
    onSuccess: async (_result, variables) => {
      await refresh();
      toast({ title: variables.action === 'publish' ? 'Opportunity published' : 'Opportunity closed', variant: 'success' });
    },
    onError: (error: unknown) => toast({ title: 'Could not update opportunity', message: errorMessage(error), variant: 'danger' }),
  });
  const statusMutation = useMutation({
    mutationFn: ({ id, status }: { id: string; status: ReviewStatus }) => updateCareerBidStatus(id, status),
    onSuccess: async (_result, variables) => {
      await refresh();
      setReviewStatuses((current) => {
        const next = { ...current };
        delete next[variables.id];
        return next;
      });
      toast({ title: 'Bid review status updated', variant: 'success' });
    },
    onError: (error: unknown) => toast({ title: 'Could not update bid status', message: errorMessage(error), variant: 'danger' }),
  });
  const awardMutation = useMutation({
    mutationFn: awardCareerBid,
    onSuccess: async () => {
      await refresh();
      toast({ title: 'Bid awarded', message: 'Other bids for this opportunity were marked not selected.', variant: 'success' });
    },
    onError: (error: unknown) => toast({ title: 'Could not award bid', message: errorMessage(error), variant: 'danger' }),
  });
  const completeMutation = useMutation({
    mutationFn: ({ id, action }: { id: string; action?: 'deliver_without_payment' }) =>
      completeCareerOpportunity(id, action),
    onSuccess: async () => {
      await refresh();
      toast({ title: 'Work submitted to service owner', message: 'The customer can now view the delivered work and the career payout is pending.', variant: 'success' });
    },
    onError: (error: unknown) => toast({ title: 'Could not complete opportunity', message: errorMessage(error), variant: 'danger' }),
  });
  const paidMutation = useMutation({
    mutationFn: ({ id, reference }: { id: string; reference: string }) => markCareerPayoutPaid(id, reference),
    onSuccess: async (_result, variables) => {
      await refresh();
      setPaymentReferences((current) => ({ ...current, [variables.id]: '' }));
      toast({ title: 'Career payout recorded', variant: 'success' });
    },
    onError: (error: unknown) => toast({ title: 'Could not record payout', message: errorMessage(error), variant: 'danger' }),
  });

  if (
    opportunitiesQuery.isPending
    || bidsQuery.isPending
    || (tab === 'payouts' && payoutsQuery.isPending)
  ) {
    return <div className="flex justify-center p-12"><Spinner size="lg" /></div>;
  }
  if (
    opportunitiesQuery.isError
    || bidsQuery.isError
    || (tab === 'payouts' && payoutsQuery.isError)
  ) {
    return <Alert variant="danger" title="Career workflow could not be loaded">
      {errorMessage(opportunitiesQuery.error || bidsQuery.error || payoutsQuery.error)}
    </Alert>;
  }

  const opportunities = opportunitiesQuery.data.items;
  const bids = bidsQuery.data.items;
  const payouts = payoutsQuery.data || [];

  const renderBid = (bid: CareerAdminBid) => {
    const selectedStatus = reviewStatuses[bid._id]
      || (bid.status === 'submitted' || bid.status === 'under_review' || bid.status === 'shortlisted' || bid.status === 'not_selected'
        ? bid.status === 'submitted' ? 'under_review' : bid.status
        : 'under_review');
    const requestStatus = bid.serviceRequest.careerListing.status;
    const links = [
      { label: 'LinkedIn', url: safeExternalUrl(bid.applicant.links.linkedin) },
      { label: 'Portfolio', url: safeExternalUrl(bid.applicant.links.portfolio) },
      { label: 'GitHub', url: safeExternalUrl(bid.applicant.links.github) },
    ].filter((link): link is { label: string; url: string } => Boolean(link.url));
    const canReview = requestStatus === 'published' && bid.status !== 'awarded';
    const cvUrl = safeExternalUrl(bid.applicant.cv.url);

    return (
      <Card key={bid._id} className="space-y-4 p-5">
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
          <div className="flex gap-3">
            <Avatar src={safeExternalUrl(bid.applicant.avatarUrl) || undefined} name={bid.applicant.name} size="md" />
            <div>
              <p className="text-xs text-text-muted">{bid.serviceRequest.reference} · {new Date(bid.createdAt).toLocaleString()}</p>
              <h3 className="mt-1 text-lg font-semibold text-text">{bid.applicant.name}</h3>
              <p className="mt-1 text-sm text-text-muted">
                {bid.applicant.email} · {bid.applicant.phone} · {bid.applicant.country}
              </p>
              <p className="mt-1 text-sm text-text">{bid.applicant.profession}</p>
            </div>
          </div>
          <Badge variant={bid.status === 'awarded' ? 'success' : bid.status === 'not_selected' ? 'danger' : 'info'}>
            {label(bid.status)}
          </Badge>
        </div>

        <div className="grid gap-3 border-t border-border pt-4 sm:grid-cols-2">
          <div>
            <p className="text-xs font-semibold uppercase text-text-muted">Opportunity</p>
            <p className="mt-1 font-medium text-text">{bid.serviceRequest.serviceName}</p>
            <p className="mt-1 text-sm text-text-muted">
              {bid.serviceRequest.payment.status === 'paid' ? 'Customer paid' : 'Payment pending'}{' '}
              {formatPaidAmount(bid.serviceRequest.payment.amountMinor, bid.serviceRequest.payment.currency)}
              {' · '}career share {formatKes(bid.serviceRequest.careerListing.payoutAmountKes || 0)}
            </p>
          </div>
          <div>
            <p className="text-xs font-semibold uppercase text-text-muted">Skills</p>
            <p className="mt-1 text-sm text-text-muted">{bid.applicant.skills.join(', ') || 'No skills listed'}</p>
          </div>
        </div>

        <div>
          <h4 className="text-sm font-semibold text-text">Proposal</h4>
          <p className="mt-1 whitespace-pre-line text-sm text-text-muted">{bid.proposal}</p>
        </div>
        <div className="flex flex-wrap gap-3 text-sm">
          {cvUrl && <a className="text-accent underline" href={cvUrl} target="_blank" rel="noreferrer">View CV: {bid.applicant.cv.filename}</a>}
          {links.map((link) => <a key={link.label} className="text-accent underline" href={link.url} target="_blank" rel="noreferrer">{link.label}</a>)}
        </div>

        {canReview && (
          <div className="flex flex-col gap-2 border-t border-border pt-4 sm:flex-row">
            <Select
              value={selectedStatus}
              options={[
                { value: 'under_review', label: 'Under review' },
                { value: 'shortlisted', label: 'Shortlisted' },
                { value: 'not_selected', label: 'Not selected' },
              ]}
              onChange={(event) => setReviewStatuses((current) => ({
                ...current,
                [bid._id]: event.target.value as ReviewStatus,
              }))}
            />
            <Button
              variant="outline"
              disabled={selectedStatus === bid.status}
              loading={statusMutation.isPending && statusMutation.variables?.id === bid._id}
              onClick={() => statusMutation.mutate({ id: bid._id, status: selectedStatus })}
            >
              Save review
            </Button>
            <Button
              variant="primary"
              disabled={bid.status === 'not_selected'}
              loading={awardMutation.isPending && awardMutation.variables === bid._id}
              onClick={() => awardMutation.mutate(bid._id)}
            >
              Award job
            </Button>
          </div>
        )}
        {bid.status === 'awarded' && requestStatus === 'awarded' && (
          <div className="space-y-4 border-t border-border pt-4">
            {bid.submission && (
              <div className="rounded border border-border p-4">
                <p className="font-semibold text-text">Winning bidder submission</p>
                <p className="mt-1 text-xs text-text-muted">
                  Submitted {new Date(bid.submission.submittedAt).toLocaleString()}
                </p>
                {bid.submission.message && <p className="mt-2 whitespace-pre-line text-sm text-text-muted">{bid.submission.message}</p>}
                <p className="mt-2 text-sm text-text-muted">
                  Total hours spent: {bid.submission.totalHours}
                </p>
                {bid.submission.url && (
                  <a className="mt-2 block break-all text-sm text-accent underline" href={safeExternalUrl(bid.submission.url) || '#'} target="_blank" rel="noreferrer">
                    Open submitted link
                  </a>
                )}
                {bid.submission.attachments.map((file) => (
                  <a key={file.url} className="mt-2 block break-all text-sm text-accent underline" href={safeExternalUrl(file.url) || '#'} target="_blank" rel="noreferrer">
                    Download {file.filename}
                  </a>
                ))}
              </div>
            )}
            {bid.serviceRequest.payment.status !== 'paid' ? (
              bid.submission ? (
                <div className="space-y-2">
                  <p className="text-sm text-text-muted">
                    Waiting for customer payment before this work can be delivered.
                  </p>
                  <Button
                    variant="outline"
                    loading={completeMutation.isPending
                      && completeMutation.variables?.id === bid.serviceRequest._id
                      && completeMutation.variables?.action === 'deliver_without_payment'}
                    onClick={() => completeMutation.mutate({
                      id: bid.serviceRequest._id,
                      action: 'deliver_without_payment',
                    })}
                  >
                    Deliver without payment
                  </Button>
                </div>
              ) : (
                <p className="text-sm text-text-muted">Waiting for the winning bidder to submit completed work.</p>
              )
            ) : bid.submission ? (
              <Button
                loading={completeMutation.isPending
                  && completeMutation.variables?.id === bid.serviceRequest._id
                  && !completeMutation.variables?.action}
                onClick={() => completeMutation.mutate({ id: bid.serviceRequest._id })}
              >
                Submit to service owner
              </Button>
            ) : (
              <p className="text-sm text-text-muted">Waiting for the winning bidder to submit completed work.</p>
            )}
          </div>
        )}
      </Card>
    );
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-text">Career opportunities & bids</h1>
        <p className="mt-1 text-sm text-text-muted">
          Approve paid customer service requests for Career, assess proposals, award jobs, and record payouts.
        </p>
      </div>

      <Tabs
        tabs={[
          { value: 'opportunities', label: `Service requests (${opportunitiesQuery.data.meta.total})` },
          { value: 'bids', label: `Bids (${bidsQuery.data.meta.total})` },
          { value: 'payouts', label: payoutsQuery.data ? `Payouts (${payoutsQuery.data.length})` : 'Payouts' },
        ]}
        value={tab}
        onChange={(value) => setTab(value as AdminTab)}
      />

      {tab === 'opportunities' && (
        <div className="space-y-4">
          {opportunities.length === 0 ? (
            <Card className="p-6"><EmptyState title="No paid service requests yet" description="Customer service requests will appear here after payment." /></Card>
          ) : opportunities.map((opportunity) => {
            const listingStatus = opportunity.careerListing?.status || 'not_listed';
            const assignedTo = typeof opportunity.assignedTo === 'object' && opportunity.assignedTo
              ? opportunity.assignedTo._id
              : opportunity.assignedTo;
            const canPublish = opportunity.status === 'submitted'
              && !assignedTo
              && !['awarded', 'completed'].includes(listingStatus);
            return (
              <Card key={opportunity._id} className="space-y-4 p-5">
                <div className="flex flex-col justify-between gap-3 sm:flex-row">
                  <div>
                    <p className="text-xs text-text-muted">{opportunity.reference} · {new Date(opportunity.createdAt).toLocaleString()}</p>
                    <h2 className="mt-1 text-lg font-semibold text-text">{opportunity.serviceName}</h2>
                    <p className="mt-1 text-sm text-text-muted">
                      {opportunity.contact.name} · {opportunity.contact.email} · {opportunity.contact.phone || 'No phone'} · {opportunity.contact.country}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-start gap-2">
                    <Badge variant={listingStatus === 'published' ? 'success' : listingStatus === 'pending_approval' ? 'warning' : 'default'}>
                      {label(listingStatus)}
                    </Badge>
                    <Badge variant="info">{opportunity.careerBidCount} bids</Badge>
                  </div>
                </div>
                <p className="whitespace-pre-line text-sm text-text">{opportunity.details}</p>
                <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4">
                  <div>
                    <p className="text-sm text-text-muted">
                      {opportunity.payment.status === 'paid' ? 'Customer paid' : 'Payment pending'}{' '}
                      {formatPaidAmount(opportunity.payment.amountMinor, opportunity.payment.currency)}
                      {' · '}service status {label(opportunity.status)}
                    </p>
                    {opportunity.careerListing?.payoutAmountKes != null && (
                      <p className="mt-1 text-sm font-medium text-accent">
                        Career share: {formatKes(opportunity.careerListing.payoutAmountKes)}
                        {' '}({opportunity.careerListing.sharePercentage}% of {formatKes(opportunity.careerListing.fullAmountKes || opportunity.amountKes || 0)})
                      </p>
                    )}
                    {opportunity.amountKes == null && (
                      <p className="mt-1 text-sm text-warning">KES conversion is unavailable; this request cannot be published yet.</p>
                    )}
                  </div>
                  {canPublish && listingStatus === 'published' ? (
                    <Button
                      variant="outline"
                      loading={listingMutation.isPending && listingMutation.variables?.id === opportunity._id}
                      onClick={() => listingMutation.mutate({ id: opportunity._id, action: 'close' })}
                    >
                      Close listing
                    </Button>
                  ) : canPublish ? (
                    <Button
                      loading={listingMutation.isPending && listingMutation.variables?.id === opportunity._id}
                      disabled={opportunity.amountKes == null}
                      onClick={() => listingMutation.mutate({ id: opportunity._id, action: 'publish' })}
                    >
                      {listingStatus === 'pending_approval' ? 'Approve & publish' : 'Publish to Careers'}
                    </Button>
                  ) : null}
                </div>
              </Card>
            );
          })}
          {opportunitiesQuery.data.meta.totalPages > 1 && (
            <Pager
              page={opportunitiesQuery.data.meta.page}
              totalPages={opportunitiesQuery.data.meta.totalPages}
              total={opportunitiesQuery.data.meta.total}
              onPageChange={setOpportunitiesPage}
            />
          )}
        </div>
      )}

      {tab === 'bids' && (
        <div className="space-y-4">
          {bids.length === 0 ? (
            <Card className="p-6"><EmptyState title="No bids have been submitted" description="Bids for published service opportunities will appear here." /></Card>
          ) : bids.map(renderBid)}
          {bidsQuery.data.meta.totalPages > 1 && (
            <Pager
              page={bidsQuery.data.meta.page}
              totalPages={bidsQuery.data.meta.totalPages}
              total={bidsQuery.data.meta.total}
              onPageChange={setBidsPage}
            />
          )}
        </div>
      )}

      {tab === 'payouts' && (
        <div className="space-y-4">
          {payouts.length === 0 ? (
            <Card className="p-6"><EmptyState title="No completed career work to pay" description="When an awarded job is marked complete, its user share will appear here." /></Card>
          ) : payouts.map((payout) => (
            <Card key={payout.serviceRequestId} className="space-y-4 p-5">
              <div className="flex flex-col justify-between gap-3 sm:flex-row">
                <div>
                  <p className="text-xs text-text-muted">{payout.reference} · Completed {new Date(payout.completedAt).toLocaleDateString()}</p>
                  <h3 className="mt-1 font-semibold text-text">{payout.serviceName}</h3>
                  <p className="mt-1 text-sm text-text-muted">
                    {payout.careerUser?.name || 'Career user'} · {payout.careerUser?.email || 'No email'} · {payout.careerUser?.phone || 'No phone'}
                  </p>
                </div>
                <div className="sm:text-right">
                  <p className="text-lg font-bold text-accent">{formatKes(payout.amountKes)}</p>
                  <Badge variant={payout.status === 'paid' ? 'success' : 'warning'}>{payout.status}</Badge>
                </div>
              </div>

              {payout.settlementDetails ? (
                <div className="rounded border border-border p-3 text-sm">
                  <p className="font-medium text-text">
                    {payout.settlementDetails.method === 'mpesa' ? 'M-Pesa' : 'Bank transfer'}
                    {' · '}{payout.settlementDetails.accountName}
                  </p>
                  {payout.settlementDetails.method === 'mpesa' ? (
                    <p className="mt-1 text-text-muted">{payout.settlementDetails.phone}</p>
                  ) : (
                    <p className="mt-1 text-text-muted">
                      {payout.settlementDetails.bankName} · {payout.settlementDetails.accountNumber}
                      {payout.settlementDetails.branch ? ` · ${payout.settlementDetails.branch}` : ''}
                      {payout.settlementDetails.swiftCode ? ` · SWIFT ${payout.settlementDetails.swiftCode}` : ''}
                    </p>
                  )}
                </div>
              ) : (
                <Alert variant="warning" title="Settlement details not saved">
                  The career user must add settlement details before you can record payment.
                </Alert>
              )}

              {payout.status === 'paid' ? (
                <p className="border-t border-border pt-3 text-sm text-text-muted">
                  Paid {payout.paidAt ? new Date(payout.paidAt).toLocaleString() : ''}
                  {payout.paymentReference ? ` · Reference ${payout.paymentReference}` : ''}
                </p>
              ) : (
                <div className="flex flex-col gap-2 border-t border-border pt-4 sm:flex-row">
                  <Input
                    required
                    minLength={3}
                    maxLength={120}
                    value={paymentReferences[payout.serviceRequestId] || ''}
                    onChange={(event) => setPaymentReferences((current) => ({
                      ...current,
                      [payout.serviceRequestId]: event.target.value,
                    }))}
                    placeholder="M-Pesa / bank payment reference"
                  />
                  <Button
                    disabled={!payout.settlementDetails || !paymentReferences[payout.serviceRequestId]?.trim()}
                    loading={paidMutation.isPending && paidMutation.variables?.id === payout.serviceRequestId}
                    onClick={() => paidMutation.mutate({
                      id: payout.serviceRequestId,
                      reference: paymentReferences[payout.serviceRequestId].trim(),
                    })}
                  >
                    Record as paid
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
