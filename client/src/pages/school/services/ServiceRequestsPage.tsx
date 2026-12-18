import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Alert, Badge, Button, Card, Select, Spinner, Textarea } from '@/components/ui';
import {
  assignServiceRequest,
  listServiceRequests,
  reviewServiceRequest,
  reviewServiceRequestFeedback,
} from '@/api/school/services';
import { listStaff } from '@/api/school/staff';
import { useToast } from '@/hooks/useToast';
import { errorMessage } from '@/utils/errorMessage';
import { formatMoney } from '@/utils/formatMoney';
import { QUERY_KEYS } from '@/utils/constants';
import type { ServiceRequest } from '@/types/services';

const label = (value: string) => (value === 'completed' ? 'delivered' : value.replaceAll('_', ' '));

export default function ServiceRequestsPage() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [assignees, setAssignees] = useState<Record<string, string>>({});
  const [reviewMessages, setReviewMessages] = useState<Record<string, string>>({});
  const [feedbackResponses, setFeedbackResponses] = useState<Record<string, string>>({});
  const requestsQuery = useQuery({
    queryKey: [...QUERY_KEYS.SERVICE_REQUESTS, 'admin'],
    queryFn: () => listServiceRequests({ limit: 100 }),
  });
  const staffQuery = useQuery({
    queryKey: [...QUERY_KEYS.STAFF, 'service-assignable'],
    queryFn: () => listStaff({ limit: 100 }),
  });

  const refresh = () => queryClient.invalidateQueries({ queryKey: [...QUERY_KEYS.SERVICE_REQUESTS, 'admin'] });
  const assignMutation = useMutation({
    mutationFn: ({ requestId, staffId }: { requestId: string; staffId: string }) => assignServiceRequest(requestId, staffId),
    onSuccess: async () => {
      await refresh();
      toast({ title: 'Request assigned', variant: 'success' });
    },
    onError: (error: unknown) => toast({ title: 'Could not assign request', message: errorMessage(error), variant: 'danger' }),
  });
  const reviewMutation = useMutation({
    mutationFn: ({ requestId, decision, message }: { requestId: string; decision: 'deliver' | 'revise'; message: string }) =>
      reviewServiceRequest(requestId, decision, message),
    onSuccess: async (_response, variables) => {
      await refresh();
      setReviewMessages((previous) => ({ ...previous, [variables.requestId]: '' }));
      toast({
        title: variables.decision === 'deliver' ? 'Work delivered to requester' : 'Revision requested',
        variant: 'success',
      });
    },
    onError: (error: unknown) => toast({ title: 'Could not review work', message: errorMessage(error), variant: 'danger' }),
  });
  const feedbackMutation = useMutation({
    mutationFn: ({
      requestId,
      feedbackId,
      decision,
      message,
    }: {
      requestId: string;
      feedbackId: string;
      decision: 'approve_redo' | 'resolve';
      message: string;
    }) => reviewServiceRequestFeedback(requestId, feedbackId, decision, message),
    onSuccess: async (_response, variables) => {
      await refresh();
      setFeedbackResponses((previous) => ({ ...previous, [variables.feedbackId]: '' }));
      toast({
        title: variables.decision === 'approve_redo' ? 'Redo approved and returned to staff' : 'Feedback resolved',
        variant: 'success',
      });
    },
    onError: (error: unknown) => toast({ title: 'Could not review customer feedback', message: errorMessage(error), variant: 'danger' }),
  });

  if (requestsQuery.isLoading || staffQuery.isLoading) return <div className="flex justify-center p-12"><Spinner size="lg" /></div>;
  if (requestsQuery.isError || staffQuery.isError) {
    return <Alert variant="danger" title="Service requests could not be loaded">Refresh the page and try again.</Alert>;
  }

  const requests = requestsQuery.data?.items || [];
  const staff = (staffQuery.data?.items || []).filter((person) => person.isActive && ['admin', 'accountant', 'trainer'].includes(person.role));

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-text">Service requests</h1>
        <p className="mt-1 text-sm text-text-muted">Requests appear here before payment. Assign work to staff, review submissions, and deliver completed work after payment.</p>
      </div>
      {requests.length === 0 ? (
        <Card><p className="text-sm text-text-muted">There are no paid service requests to review.</p></Card>
      ) : (
        <div className="space-y-4">
          {requests.map((serviceRequest: ServiceRequest) => {
            const assignedTo = typeof serviceRequest.assignedTo === 'object' && serviceRequest.assignedTo
              ? serviceRequest.assignedTo._id
              : serviceRequest.assignedTo || '';
            return (
              <Card key={serviceRequest._id} className="space-y-4">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                  <div>
                    <p className="text-xs text-text-muted">{serviceRequest.reference} · {new Date(serviceRequest.createdAt).toLocaleString()}</p>
                    <h2 className="mt-1 text-lg font-semibold text-text">{serviceRequest.serviceName}</h2>
                    <p className="mt-1 text-sm text-text-muted">
                      {serviceRequest.contact.name} · {serviceRequest.contact.email} · {serviceRequest.contact.phone || 'No phone'} · {serviceRequest.contact.country}
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <Badge variant={serviceRequest.payment.status === 'paid' ? 'success' : 'warning'}>{serviceRequest.payment.status}</Badge>
                    <Badge variant="info">{label(serviceRequest.status)}</Badge>
                  </div>
                </div>
                <p className="whitespace-pre-line text-sm text-text">{serviceRequest.details}</p>
                {serviceRequest.requestUrl && (
                  <a
                    className="block break-all text-sm text-accent underline"
                    href={serviceRequest.requestUrl}
                    target="_blank"
                    rel="noreferrer"
                  >
                    Open requester’s reference link
                  </a>
                )}
                {serviceRequest.requestAttachments?.length > 0 && (
                  <div className="space-y-1">
                    <p className="text-sm font-medium text-text">Requester files</p>
                    {serviceRequest.requestAttachments.map((file) => (
                      <a
                        key={file.url}
                        className="block break-all text-sm text-accent underline"
                        href={file.url}
                        target="_blank"
                        rel="noreferrer"
                      >
                        {file.filename}
                      </a>
                    ))}
                  </div>
                )}
                {serviceRequest.pricingType === 'hourly' && (
                  <p className="text-sm text-text-muted">
                    Hourly rate {formatMoney(serviceRequest.servicePriceUsdCents, 'USD')} · estimated {serviceRequest.estimatedHours} hours
                  </p>
                )}
                <p className="text-sm text-text-muted">
                  {serviceRequest.payment.status === 'paid' ? 'Paid' : 'Payment pending'}{' '}
                  {formatMoney(serviceRequest.payment.amountMinor, serviceRequest.payment.currency)} via {serviceRequest.payment.provider === 'mpesa' ? 'M-Pesa' : 'Paystack'}
                </p>

                {['submitted', 'assigned', 'revision_requested'].includes(serviceRequest.status) && (
                  <div className="flex flex-col gap-2 border-t border-border pt-4 sm:flex-row">
                    <Select
                      options={staff.map((person) => ({ value: person._id, label: `${person.name} (${person.role})` }))}
                      placeholder="Select staff member"
                      value={assignees[serviceRequest._id] || assignedTo}
                      onChange={(event) => setAssignees((previous) => ({ ...previous, [serviceRequest._id]: event.target.value }))}
                    />
                    <Button
                      variant="outline"
                      disabled={!(assignees[serviceRequest._id] || assignedTo)}
                      loading={assignMutation.isPending && assignMutation.variables?.requestId === serviceRequest._id}
                      onClick={() => assignMutation.mutate({
                        requestId: serviceRequest._id,
                        staffId: assignees[serviceRequest._id] || assignedTo,
                      })}
                    >
                      {serviceRequest.status === 'assigned' ? 'Reassign' : 'Assign'}
                    </Button>
                  </div>
                )}

                {serviceRequest.status === 'work_submitted' && (
                  <div className="space-y-3 border-t border-border pt-4">
                    <h3 className="font-semibold text-text">Staff submission</h3>
                    {serviceRequest.submission?.message && <p className="whitespace-pre-line text-sm text-text-muted">{serviceRequest.submission.message}</p>}
                    {serviceRequest.submission?.url && <a className="block break-all text-sm text-accent underline" href={serviceRequest.submission.url} target="_blank" rel="noreferrer">Open submitted link</a>}
                    {serviceRequest.submission?.attachments.map((file) => (
                      <a key={file.url} className="block break-all text-sm text-accent underline" href={file.url} target="_blank" rel="noreferrer">{file.filename}</a>
                    ))}
                    <Textarea
                      maxLength={2000}
                      placeholder="Feedback is required when requesting revisions"
                      value={reviewMessages[serviceRequest._id] || ''}
                      onChange={(event) => setReviewMessages((previous) => ({ ...previous, [serviceRequest._id]: event.target.value }))}
                    />
                    <div className="flex flex-wrap gap-2">
                      <Button
                        variant="primary"
                        loading={reviewMutation.isPending && reviewMutation.variables?.requestId === serviceRequest._id}
                        onClick={() => reviewMutation.mutate({ requestId: serviceRequest._id, decision: 'deliver', message: '' })}
                      >
                        Approve and deliver
                      </Button>
                      <Button
                        variant="outline"
                        disabled={!reviewMessages[serviceRequest._id]?.trim()}
                        loading={reviewMutation.isPending && reviewMutation.variables?.requestId === serviceRequest._id}
                        onClick={() => reviewMutation.mutate({
                          requestId: serviceRequest._id,
                          decision: 'revise',
                          message: reviewMessages[serviceRequest._id].trim(),
                        })}
                      >
                        Request revision
                      </Button>
                    </div>
                  </div>
                )}
                {!!serviceRequest.feedback?.length && (
                  <div className="space-y-3 border-t border-border pt-4">
                    <h3 className="font-semibold text-text">Customer feedback</h3>
                    {serviceRequest.feedback.map((feedback) => (
                      <div key={feedback._id} className="space-y-2 rounded border border-border p-3">
                        <div className="flex flex-wrap justify-between gap-2">
                          <p className="font-medium capitalize text-text">{feedback.type.replaceAll('_', ' ')}</p>
                          <Badge variant={feedback.status === 'pending' ? 'warning' : 'info'}>
                            {feedback.status.replaceAll('_', ' ')}
                          </Badge>
                        </div>
                        <p className="whitespace-pre-line text-sm text-text-muted">{feedback.message}</p>
                        {feedback.attachments.map((file) => (
                          <a
                            key={file.url}
                            className="block break-all text-sm text-accent underline"
                            href={file.url}
                            target="_blank"
                            rel="noreferrer"
                          >
                            {file.filename}
                          </a>
                        ))}
                        {feedback.adminResponse && (
                          <p className="whitespace-pre-line text-sm text-text">
                            Admin response: {feedback.adminResponse}
                          </p>
                        )}
                        {feedback.status === 'pending' && (
                          <div className="space-y-2 border-t border-border pt-3">
                            <Textarea
                              maxLength={2000}
                              placeholder="Optional response to the customer"
                              value={feedbackResponses[feedback._id] || ''}
                              onChange={(event) => setFeedbackResponses((previous) => ({
                                ...previous,
                                [feedback._id]: event.target.value,
                              }))}
                            />
                            <div className="flex flex-wrap gap-2">
                              {feedback.type === 'redo' && (
                                <Button
                                  variant="primary"
                                  loading={feedbackMutation.isPending && feedbackMutation.variables?.feedbackId === feedback._id}
                                  onClick={() => feedbackMutation.mutate({
                                    requestId: serviceRequest._id,
                                    feedbackId: feedback._id,
                                    decision: 'approve_redo',
                                    message: feedbackResponses[feedback._id] || '',
                                  })}
                                >
                                  Approve redo
                                </Button>
                              )}
                              <Button
                                variant="outline"
                                loading={feedbackMutation.isPending && feedbackMutation.variables?.feedbackId === feedback._id}
                                onClick={() => feedbackMutation.mutate({
                                  requestId: serviceRequest._id,
                                  feedbackId: feedback._id,
                                  decision: 'resolve',
                                  message: feedbackResponses[feedback._id] || '',
                                })}
                              >
                                Resolve feedback
                              </Button>
                            </div>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}
                {serviceRequest.status === 'completed' && (
                  <p className="border-t border-border pt-3 text-sm text-text-muted">Delivered to the requester on {serviceRequest.deliveredAt ? new Date(serviceRequest.deliveredAt).toLocaleString() : '—'}.</p>
                )}
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
