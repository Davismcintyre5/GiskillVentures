import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Alert, Badge, Button, Card, Input, Spinner, Textarea } from '@/components/ui';
import { listAssignedServiceRequests, submitServiceWork, uploadServiceDeliverable } from '@/api/school/services';
import { useToast } from '@/hooks/useToast';
import { errorMessage } from '@/utils/errorMessage';
import { formatMoney } from '@/utils/formatMoney';
import { QUERY_KEYS } from '@/utils/constants';
import type { ServiceRequest } from '@/types/services';

type Attachment = { url: string; filename: string };
const MAX_FILES = 10;
const MAX_FILE_SIZE = 25 * 1024 * 1024;
const label = (value: string) => value.replaceAll('_', ' ');

export default function AssignedServiceWorkPage({ portal = 'school' }: { portal?: 'school' | 'teacher' }) {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [messages, setMessages] = useState<Record<string, string>>({});
  const [urls, setUrls] = useState<Record<string, string>>({});
  const [attachments, setAttachments] = useState<Record<string, Attachment[]>>({});
  const requestsQuery = useQuery({
    queryKey: [...QUERY_KEYS.SERVICE_REQUESTS, 'assigned', portal],
    queryFn: () => listAssignedServiceRequests(portal),
  });

  const refresh = () => queryClient.invalidateQueries({ queryKey: [...QUERY_KEYS.SERVICE_REQUESTS, 'assigned', portal] });
  const uploadMutation = useMutation({
    mutationFn: ({ requestId, file }: { requestId: string; file: File }) => uploadServiceDeliverable(portal, requestId, file),
    onSuccess: (response, variables) => {
      setAttachments((previous) => ({
        ...previous,
        [variables.requestId]: [...(previous[variables.requestId] || []), response],
      }));
      toast({ title: 'File uploaded', variant: 'success' });
    },
    onError: (error: unknown) => toast({ title: 'Could not upload file', message: errorMessage(error), variant: 'danger' }),
  });
  const submitMutation = useMutation({
    mutationFn: ({ requestId }: { requestId: string }) => submitServiceWork(portal, requestId, {
      message: messages[requestId] || '',
      url: urls[requestId] || '',
      attachments: attachments[requestId] || [],
    }),
    onSuccess: async (_response, variables) => {
      await refresh();
      toast({ title: 'Work sent for admin review', variant: 'success' });
      setMessages((previous) => ({ ...previous, [variables.requestId]: '' }));
      setUrls((previous) => ({ ...previous, [variables.requestId]: '' }));
      setAttachments((previous) => ({ ...previous, [variables.requestId]: [] }));
    },
    onError: (error: unknown) => toast({ title: 'Could not submit work', message: errorMessage(error), variant: 'danger' }),
  });

  if (requestsQuery.isLoading) return <div className="flex justify-center p-12"><Spinner size="lg" /></div>;
  if (requestsQuery.isError) return <Alert variant="danger" title="Assigned work could not be loaded">Refresh the page and try again.</Alert>;

  const requests = requestsQuery.data || [];
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-text">Assigned service work</h1>
        <p className="mt-1 text-sm text-text-muted">Complete the request and submit your work for admin review.</p>
      </div>
      {requests.length === 0 ? (
        <Card><p className="text-sm text-text-muted">No service work is currently assigned to you.</p></Card>
      ) : (
        <div className="space-y-4">
          {requests.map((serviceRequest: ServiceRequest) => (
            <Card key={serviceRequest._id} className="space-y-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="text-xs text-text-muted">{serviceRequest.reference}</p>
                  <h2 className="mt-1 text-lg font-semibold text-text">{serviceRequest.serviceName}</h2>
                  <p className="text-sm text-text-muted">
                    {serviceRequest.contact.name} · {serviceRequest.contact.email} · {serviceRequest.contact.phone || 'No phone'} · {serviceRequest.contact.country}
                  </p>
                </div>
                <Badge variant={serviceRequest.status === 'work_submitted' ? 'warning' : 'info'}>{label(serviceRequest.status)}</Badge>
              </div>
              <p className="whitespace-pre-line text-sm text-text">{serviceRequest.details}</p>
              <p className="text-sm text-text-muted">
                {serviceRequest.payment.status === 'paid' ? 'Paid' : 'Payment pending'}{' '}
                {formatMoney(serviceRequest.payment.amountMinor, serviceRequest.payment.currency)}
                {serviceRequest.pricingType === 'hourly'
                  ? ` · ${formatMoney(serviceRequest.servicePriceUsdCents, 'USD')}/hour · estimated ${serviceRequest.estimatedHours} hours`
                  : ''}
              </p>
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
              {serviceRequest.status === 'revision_requested' && serviceRequest.review?.message && (
                <Alert variant="warning" title="Admin requested a revision">{serviceRequest.review.message}</Alert>
              )}
              {serviceRequest.status === 'work_submitted' ? (
                <p className="text-sm text-text-muted">Your work has been submitted and is waiting for admin review.</p>
              ) : (
                <div className="space-y-3 border-t border-border pt-4">
                  <Textarea
                    maxLength={4000}
                    placeholder="Work summary"
                    value={messages[serviceRequest._id] || ''}
                    onChange={(event) => setMessages((previous) => ({ ...previous, [serviceRequest._id]: event.target.value }))}
                  />
                  <Input
                    type="url"
                    placeholder="HTTPS deliverable link (optional)"
                    value={urls[serviceRequest._id] || ''}
                    onChange={(event) => setUrls((previous) => ({ ...previous, [serviceRequest._id]: event.target.value }))}
                  />
                  <label className="block text-sm text-text-muted">
                    Upload deliverables (up to 10 files, 25 MB each)
                    <input
                      className="mt-1 block w-full text-sm"
                      type="file"
                      multiple
                      disabled={uploadMutation.isPending && uploadMutation.variables?.requestId === serviceRequest._id}
                      onChange={async (event) => {
                        const files = Array.from(event.currentTarget.files || []);
                        event.currentTarget.value = '';
                        const alreadyAttached = attachments[serviceRequest._id] || [];
                        if (alreadyAttached.length + files.length > MAX_FILES) {
                          toast({ title: `A maximum of ${MAX_FILES} files may be attached`, variant: 'danger' });
                          return;
                        }
                        const oversized = files.find((file) => file.size > MAX_FILE_SIZE);
                        if (oversized) {
                          toast({ title: 'File exceeds the 25 MB limit', message: oversized.name, variant: 'danger' });
                          return;
                        }
                        for (const file of files) {
                          try {
                            await uploadMutation.mutateAsync({ requestId: serviceRequest._id, file });
                          } catch {
                            break;
                          }
                        }
                      }}
                    />
                  </label>
                  {uploadMutation.isPending && uploadMutation.variables?.requestId === serviceRequest._id && <p className="text-xs text-text-muted">Uploading…</p>}
                  {(attachments[serviceRequest._id] || []).map((file) => (
                    <a key={file.url} href={file.url} target="_blank" rel="noreferrer" className="block break-all text-xs text-accent underline">
                      Attached: {file.filename}
                    </a>
                  ))}
                  <Button
                    loading={submitMutation.isPending && submitMutation.variables?.requestId === serviceRequest._id}
                    disabled={uploadMutation.isPending && uploadMutation.variables?.requestId === serviceRequest._id}
                    onClick={() => submitMutation.mutate({ requestId: serviceRequest._id })}
                  >
                    Submit for review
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
