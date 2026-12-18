import { useEffect, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Alert,
  Avatar,
  Badge,
  Button,
  Card,
  FormField,
  Input,
  Modal,
  Select,
  Spinner,
  Switch,
} from '@/components/ui';
import {
  getCareerSettings,
  listCareerApplicants,
  listCareerRequests,
  updateCareerRequestStatus,
  updateCareerSettings,
} from '@/api/school/career';
import { useToast } from '@/hooks/useToast';
import { errorMessage } from '@/utils/errorMessage';
import { formatMoney } from '@/utils/formatMoney';
import { QUERY_KEYS } from '@/utils/constants';
import type {
  CareerRegisteredApplicant,
  CareerRequest,
  CareerRequestStatus,
} from '@/types/career';

const STATUSES: CareerRequestStatus[] = [
  'submitted',
  'under_review',
  'shortlisted',
  'accepted',
  'rejected',
];

const label = (value: string) => value.replaceAll('_', ' ');

const safeExternalUrl = (value: string) => {
  try {
    const url = new URL(value);
    return ['http:', 'https:'].includes(url.protocol) ? url.href : null;
  } catch {
    return null;
  }
};

export default function CareerRequestsPage() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [applicationFeeKes, setApplicationFeeKes] = useState('');
  const [careerSharePercentage, setCareerSharePercentage] = useState('');
  const [autoPublishCareerServices, setAutoPublishCareerServices] = useState(false);
  const [statusFilter, setStatusFilter] = useState<'all' | CareerRequestStatus>('all');
  const [page, setPage] = useState(1);
  const [requestStatuses, setRequestStatuses] = useState<Record<string, CareerRequestStatus>>({});
  const [applicantsModalOpen, setApplicantsModalOpen] = useState(false);
  const [applicantsPage, setApplicantsPage] = useState(1);

  const settingsQuery = useQuery({
    queryKey: QUERY_KEYS.CAREER_SETTINGS,
    queryFn: getCareerSettings,
  });
  const requestsQuery = useQuery({
    queryKey: [...QUERY_KEYS.CAREER_REQUESTS, page, statusFilter],
    queryFn: () => listCareerRequests({
      page,
      limit: 20,
      status: statusFilter === 'all' ? undefined : statusFilter,
    }),
  });
  const applicantsQuery = useQuery({
    queryKey: [...QUERY_KEYS.CAREER_REGISTERED_APPLICANTS, applicantsPage],
    queryFn: () => listCareerApplicants({ page: applicantsPage, limit: 20 }),
    enabled: applicantsModalOpen,
  });

  useEffect(() => {
    if (settingsQuery.data) {
      setApplicationFeeKes(
        settingsQuery.data.applicationFeeKes ? String(settingsQuery.data.applicationFeeKes) : '',
      );
      setCareerSharePercentage(String(settingsQuery.data.careerSharePercentage));
      setAutoPublishCareerServices(settingsQuery.data.autoPublishCareerServices);
    }
  }, [settingsQuery.data]);

  const refreshRequests = () =>
    queryClient.invalidateQueries({ queryKey: QUERY_KEYS.CAREER_REQUESTS });
  const settingsMutation = useMutation({
    mutationFn: updateCareerSettings,
    onSuccess: async (settings) => {
      await queryClient.invalidateQueries({ queryKey: QUERY_KEYS.CAREER_SETTINGS });
      setApplicationFeeKes(String(settings.applicationFeeKes));
      setCareerSharePercentage(String(settings.careerSharePercentage));
      setAutoPublishCareerServices(settings.autoPublishCareerServices);
      toast({ title: 'Career settings saved', variant: 'success' });
    },
    onError: (error: unknown) =>
      toast({ title: 'Could not save career settings', message: errorMessage(error), variant: 'danger' }),
  });
  const statusMutation = useMutation({
    mutationFn: ({ id, status }: { id: string; status: CareerRequestStatus }) =>
      updateCareerRequestStatus(id, status),
    onSuccess: async (_request, variables) => {
      await refreshRequests();
      setRequestStatuses((previous) => {
        const next = { ...previous };
        delete next[variables.id];
        return next;
      });
      toast({ title: 'Career request updated', variant: 'success' });
    },
    onError: (error: unknown) =>
      toast({ title: 'Could not update career request', message: errorMessage(error), variant: 'danger' }),
  });

  if (settingsQuery.isLoading || requestsQuery.isLoading) {
    return <div className="flex justify-center p-12"><Spinner size="lg" /></div>;
  }
  if (settingsQuery.isError || requestsQuery.isError) {
    return <Alert variant="danger" title="Career requests could not be loaded">Refresh the page and try again.</Alert>;
  }
  if (!settingsQuery.data || !requestsQuery.data) {
    return <Alert variant="danger" title="Career requests could not be loaded">Refresh the page and try again.</Alert>;
  }

  const settings = settingsQuery.data;
  const requests = requestsQuery.data.items;
  const meta = requestsQuery.data.meta;
  const parsedFee = Number(applicationFeeKes);
  const parsedShare = Number(careerSharePercentage);
  const isFeeValid = Number.isSafeInteger(parsedFee) && parsedFee > 0;
  const isShareValid = Number.isInteger(parsedShare) && parsedShare >= 0 && parsedShare <= 100;
  const usdEstimate = settings.exchangeRateUsdToKes > 0 && isFeeValid
    ? new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' })
      .format(parsedFee / settings.exchangeRateUsdToKes)
    : null;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-text">Career management</h1>
          <p className="mt-1 text-sm text-text-muted">
            Configure career service settings and review paid career applications.
          </p>
        </div>
        <Button
          type="button"
          variant="outline"
          onClick={() => setApplicantsModalOpen(true)}
        >
          View registered applicants
        </Button>
      </div>

      <Card>
        <div className="max-w-2xl">
          <h2 className="font-semibold text-text">Career service settings</h2>
          <p className="mt-1 text-sm text-text-muted">
            Set the share paid to career users from each service amount. For example, a 50% share on KSh 1,000 gives the career user KSh 500.
          </p>
          <form
            className="mt-4 space-y-4"
            onSubmit={(event) => {
              event.preventDefault();
              if (!isShareValid) {
                toast({ title: 'Enter a whole share percentage from 0 to 100', variant: 'danger' });
                return;
              }
              settingsMutation.mutate({
                careerSharePercentage: parsedShare,
                autoPublishCareerServices,
              });
            }}
          >
            <FormField label="Career user share (%)" className="max-w-xs">
              <Input
                type="number"
                min="0"
                max="100"
                step="1"
                required
                value={careerSharePercentage}
                onChange={(event) => setCareerSharePercentage(event.target.value)}
                placeholder="Career user share"
              />
              <p className="mt-1 text-xs text-text-muted">
                Admin share: {isShareValid ? 100 - parsedShare : 100 - settings.careerSharePercentage}%
              </p>
            </FormField>
            <div className="flex items-start gap-3">
              <Switch
                id="career-auto-publish"
                checked={autoPublishCareerServices}
                onCheckedChange={setAutoPublishCareerServices}
                disabled={settingsMutation.isPending}
                label="Automatically publish career services"
              />
              <div>
                <label htmlFor="career-auto-publish" className="text-sm font-medium text-text">
                  Automatically publish submitted services
                </label>
                <p className="text-sm text-text-muted">
                  Paid, unassigned service requests appear in Careers after payment succeeds. When off, an admin must approve each request.
                </p>
              </div>
            </div>
            <Button type="submit" loading={settingsMutation.isPending} disabled={!isShareValid}>
              Save career settings
            </Button>
          </form>
        </div>
      </Card>

      <Card>
        <div className="max-w-2xl">
          <h2 className="font-semibold text-text">Application fee</h2>
          <p className="mt-1 text-sm text-text-muted">
            Set the fee in whole KES. Applicants outside Kenya are charged the USD equivalent using the service exchange rate.
          </p>
          <form
            className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-end"
            onSubmit={(event) => {
              event.preventDefault();
              if (!isFeeValid) {
                toast({ title: 'Enter a positive whole KES amount', variant: 'danger' });
                return;
              }
              settingsMutation.mutate({ applicationFeeKes: parsedFee });
            }}
          >
            <FormField
              label={`Service exchange rate: ${settings.exchangeRateUsdToKes || 'Not set'} KES per USD`}
              className="max-w-xs"
            >
              <Input
                type="number"
                min="1"
                step="1"
                required
                value={applicationFeeKes}
                onChange={(event) => setApplicationFeeKes(event.target.value)}
                placeholder="Application fee in KES"
              />
              {usdEstimate && (
                <p className="mt-1 text-xs text-text-muted">Current international estimate: {usdEstimate}</p>
              )}
            </FormField>
            <Button type="submit" loading={settingsMutation.isPending} disabled={!isFeeValid}>
              Save fee
            </Button>
          </form>
        </div>
      </Card>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 className="text-xl font-semibold text-text">Applications</h2>
          <p className="mt-1 text-sm text-text-muted">Only successfully paid applications appear here.</p>
        </div>
        <FormField label="Filter by status" className="w-full sm:max-w-xs">
          <Select
            value={statusFilter}
            options={[
              { value: 'all', label: 'All statuses' },
              ...STATUSES.map((status) => ({ value: status, label: label(status) })),
            ]}
            onChange={(event) => {
              setStatusFilter(event.target.value as 'all' | CareerRequestStatus);
              setPage(1);
            }}
          />
        </FormField>
      </div>

      {requests.length === 0 ? (
        <Card><p className="text-sm text-text-muted">There are no paid career applications to review yet.</p></Card>
      ) : (
        <div className="space-y-4">
          {requests.map((request: CareerRequest) => {
            const selectedStatus = requestStatuses[request._id] || request.status;
            const avatarUrl = safeExternalUrl(request.applicant.avatarUrl);
            const cvUrl = safeExternalUrl(request.applicant.cv.url);
            const links = [
              { label: 'LinkedIn', url: safeExternalUrl(request.applicant.links.linkedin) },
              { label: 'Portfolio', url: safeExternalUrl(request.applicant.links.portfolio) },
              { label: 'GitHub', url: safeExternalUrl(request.applicant.links.github) },
            ].filter((link): link is { label: string; url: string } => Boolean(link.url));

            return (
              <Card key={request._id} className="space-y-4">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                  <div className="flex gap-3">
                    {avatarUrl && (
                      <img
                        src={avatarUrl}
                        alt=""
                        className="h-14 w-14 rounded-full object-cover"
                      />
                    )}
                    <div>
                      <p className="text-xs text-text-muted">
                        {request.reference} · {new Date(request.createdAt).toLocaleString()}
                      </p>
                      <h3 className="mt-1 text-lg font-semibold text-text">{request.applicant.name}</h3>
                      <p className="mt-1 text-sm text-text-muted">
                        {request.applicant.email} · {request.applicant.phone} · {request.applicant.country}
                      </p>
                      <p className="mt-1 text-sm text-text">{request.applicant.profession}</p>
                    </div>
                  </div>
                  <Badge variant="info">{label(request.status)}</Badge>
                </div>

                <div>
                  <h4 className="text-sm font-semibold text-text">Skills</h4>
                  <p className="mt-1 whitespace-pre-line text-sm text-text-muted">
                    {request.applicant.skills.join(', ') || 'No skills listed'}
                  </p>
                </div>

                {request.application.message && (
                  <p className="whitespace-pre-line text-sm text-text-muted">{request.application.message}</p>
                )}

                <div className="flex flex-wrap gap-3 text-sm">
                  {cvUrl && (
                    <a className="text-accent underline" href={cvUrl} target="_blank" rel="noreferrer">
                      View CV: {request.applicant.cv.filename}
                    </a>
                  )}
                  {links.map((link) => (
                    <a key={link.label} className="text-accent underline" href={link.url} target="_blank" rel="noreferrer">
                      {link.label}
                    </a>
                  ))}
                </div>

                <p className="text-sm text-text-muted">
                  Paid {formatMoney(request.payment.amountMinor, request.payment.currency)} by{' '}
                  {request.payment.provider === 'mpesa' ? 'M-Pesa' : 'Paystack'}
                  {request.payment.receipt ? ` · Receipt ${request.payment.receipt}` : ''}
                </p>

                <div className="flex flex-col gap-2 border-t border-border pt-4 sm:flex-row">
                  <Select
                    value={selectedStatus}
                    options={STATUSES.map((status) => ({ value: status, label: label(status) }))}
                    onChange={(event) =>
                      setRequestStatuses((previous) => ({
                        ...previous,
                        [request._id]: event.target.value as CareerRequestStatus,
                      }))
                    }
                  />
                  <Button
                    variant="outline"
                    disabled={selectedStatus === request.status}
                    loading={statusMutation.isPending && statusMutation.variables?.id === request._id}
                    onClick={() => statusMutation.mutate({ id: request._id, status: selectedStatus })}
                  >
                    Update status
                  </Button>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      {meta.totalPages > 1 && (
        <div className="flex items-center justify-between">
          <p className="text-sm text-text-muted">Page {meta.page} of {meta.totalPages} · {meta.total} applications</p>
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

      <Modal
        open={applicantsModalOpen}
        onClose={() => setApplicantsModalOpen(false)}
        title="Registered career applicants"
        description="All registered applicants, including those who have not submitted an application."
        size="lg"
      >
        {applicantsQuery.isPending ? (
          <div className="flex justify-center py-12"><Spinner size="lg" /></div>
        ) : applicantsQuery.isError ? (
          <Alert variant="danger" title="Applicants could not be loaded">
            <p>{errorMessage(applicantsQuery.error)}</p>
            <Button
              type="button"
              variant="outline"
              className="mt-3"
              onClick={() => void applicantsQuery.refetch()}
            >
              Try again
            </Button>
          </Alert>
        ) : applicantsQuery.data ? (
          <div className="space-y-4">
            <p className="text-sm text-text-muted">
              {applicantsQuery.data.meta.total} registered applicant{applicantsQuery.data.meta.total === 1 ? '' : 's'}
            </p>
            {applicantsQuery.data.items.length === 0 ? (
              <Card className="p-5">
                <p className="text-sm text-text-muted">No applicants have registered yet.</p>
              </Card>
            ) : (
              <div className="space-y-3">
                {applicantsQuery.data.items.map((applicant: CareerRegisteredApplicant) => {
                  const avatarUrl = safeExternalUrl(applicant.avatarUrl);
                  const cvUrl = applicant.cv ? safeExternalUrl(applicant.cv.url) : null;
                  const links = [
                    { label: 'LinkedIn', url: safeExternalUrl(applicant.links.linkedin) },
                    { label: 'Portfolio', url: safeExternalUrl(applicant.links.portfolio) },
                    { label: 'GitHub', url: safeExternalUrl(applicant.links.github) },
                  ].filter((link): link is { label: string; url: string } => Boolean(link.url));

                  return (
                    <Card key={applicant.id} className="p-4">
                      <div className="flex items-start gap-3">
                        <Avatar src={avatarUrl || undefined} name={applicant.fullName} size="md" />
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <h3 className="font-semibold text-text">{applicant.fullName || 'Career applicant'}</h3>
                            <Badge variant={applicant.isProfileComplete ? 'success' : 'warning'}>
                              {applicant.isProfileComplete ? 'Profile complete' : 'Profile incomplete'}
                            </Badge>
                            {!applicant.isActive && <Badge variant="danger">Inactive</Badge>}
                          </div>
                          <p className="mt-1 break-words text-sm text-text-muted">
                            {applicant.email} · {applicant.phone || 'No phone'} · {applicant.country || 'Country not set'}
                          </p>
                          <p className="mt-1 text-sm text-text">
                            {applicant.profession || 'Profession not set'}
                          </p>
                          <p className="mt-2 text-sm text-text-muted">
                            Skills: {applicant.skills.length ? applicant.skills.join(', ') : 'None listed'}
                          </p>
                          <p className="mt-2 text-xs text-text-muted">
                            Registered {new Date(applicant.createdAt).toLocaleString()}
                          </p>
                          {(cvUrl || links.length > 0) && (
                            <div className="mt-3 flex flex-wrap gap-3 text-sm">
                              {cvUrl && (
                                <a href={cvUrl} target="_blank" rel="noreferrer" className="text-accent underline">
                                  View CV{applicant.cv?.filename ? `: ${applicant.cv.filename}` : ''}
                                </a>
                              )}
                              {links.map((link) => (
                                <a key={link.label} href={link.url} target="_blank" rel="noreferrer" className="text-accent underline">
                                  {link.label}
                                </a>
                              ))}
                            </div>
                          )}
                        </div>
                      </div>
                    </Card>
                  );
                })}
              </div>
            )}
            {applicantsQuery.data.meta.totalPages > 1 && (
              <div className="flex items-center justify-between border-t border-border pt-4">
                <p className="text-sm text-text-muted">
                  Page {applicantsQuery.data.meta.page} of {applicantsQuery.data.meta.totalPages}
                </p>
                <div className="flex gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={!applicantsQuery.data.meta.hasPrev}
                    onClick={() => setApplicantsPage((current) => current - 1)}
                  >
                    Previous
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={!applicantsQuery.data.meta.hasNext}
                    onClick={() => setApplicantsPage((current) => current + 1)}
                  >
                    Next
                  </Button>
                </div>
              </div>
            )}
          </div>
        ) : null}
      </Modal>
    </div>
  );
}
