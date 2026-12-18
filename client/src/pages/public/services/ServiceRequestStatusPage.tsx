import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useMutation } from '@tanstack/react-query';
import { Alert, Badge, Button, Card, FormField, Input, Spinner, Textarea } from '@/components/ui';
import {
  getPublicServiceRequestStatus,
  requestPublicServiceMeeting,
  startPublicServicePayment,
  submitPublicServiceFeedback,
  verifyPublicServicePayment,
} from '@/api/public/services';
import { errorMessage } from '@/utils/errorMessage';
import { formatMoney } from '@/utils/formatMoney';
import type { PublicServiceRequestStatus } from '@/types/services';

const MAX_FILES = 10;
const MAX_FILE_SIZE = 25 * 1024 * 1024;

export default function ServiceRequestStatusPage() {
  const [searchParams] = useSearchParams();
  const [reference, setReference] = useState('');
  const [email, setEmail] = useState('');
  const [result, setResult] = useState<PublicServiceRequestStatus | null>(null);
  const [errorText, setErrorText] = useState('');
  const [paymentErrorText, setPaymentErrorText] = useState('');
  const [paymentPromptSent, setPaymentPromptSent] = useState(false);
  const [paymentPhone, setPaymentPhone] = useState('');
  const [meetingErrorText, setMeetingErrorText] = useState('');
  const [meetingSuccessText, setMeetingSuccessText] = useState('');
  const [feedbackType, setFeedbackType] = useState<'review' | 'complaint' | 'redo'>('review');
  const [feedbackMessage, setFeedbackMessage] = useState('');
  const [feedbackFiles, setFeedbackFiles] = useState<File[]>([]);
  const [feedbackError, setFeedbackError] = useState('');

  useEffect(() => {
    const urlReference = searchParams.get('reference') || '';
    if (!urlReference) return;
    setReference(urlReference);
    setEmail(window.sessionStorage.getItem(`service-request-email:${urlReference}`) || '');
  }, [searchParams]);

  const refreshMutation = useMutation({
    mutationFn: async (credentials: { reference: string; email: string }) => {
      const current = await getPublicServiceRequestStatus(credentials);
      if (current.payment.status === 'pending') {
        return verifyPublicServicePayment(credentials);
      }
      return current;
    },
    onSuccess: (response) => {
      setResult(response);
      if (response.feedback.some((item) => item.type === 'review') && feedbackType === 'review') {
        setFeedbackType('complaint');
      }
      setErrorText('');
      setPaymentErrorText('');
      setPaymentPromptSent(false);
      setPaymentPhone(response.paymentPhone || '');
    },
    onError: (lookupError: unknown) => {
      setResult(null);
      setErrorText(errorMessage(lookupError));
    },
  });

  const paymentMutation = useMutation({
    mutationFn: (credentials: { reference: string; email: string; phone: string }) =>
      startPublicServicePayment(credentials),
    onSuccess: (response, credentials) => {
      setPaymentErrorText('');
      if (response.alreadyPaid) {
        refreshMutation.mutate(credentials);
        return;
      }
      if (response.authorizationUrl) {
        window.location.assign(response.authorizationUrl);
        return;
      }
      setPaymentPromptSent(true);
    },
    onError: (paymentError: unknown) => setPaymentErrorText(errorMessage(paymentError)),
  });

  const meetingMutation = useMutation({
    mutationFn: (type: 'live_session' | 'physical_meetup') =>
      requestPublicServiceMeeting({
        reference: reference.trim(),
        email: email.trim(),
        type,
      }),
    onSuccess: (_response, type) => {
      setMeetingErrorText('');
      setMeetingSuccessText(
        type === 'live_session' ? 'Live session request sent' : 'Physical meetup request sent',
      );
    },
    onError: (meetingError: unknown) => {
      setMeetingSuccessText('');
      setMeetingErrorText(errorMessage(meetingError));
    },
  });

  const feedbackMutation = useMutation({
    mutationFn: ({
      requestReference,
      payload,
    }: {
      requestReference: string;
      payload: { email: string; type: 'review' | 'complaint' | 'redo'; message: string; attachments: File[] };
    }) => submitPublicServiceFeedback(requestReference, payload),
    onSuccess: (response) => {
      setResult(response);
      if (response.feedback.some((item) => item.type === 'review') && feedbackType === 'review') {
        setFeedbackType('complaint');
      }
      setFeedbackMessage('');
      setFeedbackFiles([]);
      setFeedbackError('');
    },
    onError: (feedbackSubmitError: unknown) => setFeedbackError(errorMessage(feedbackSubmitError)),
  });

  const lookup = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    refreshMutation.mutate({ reference: reference.trim(), email: email.trim() });
  };

  const submitFeedback = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!result) return;
    setFeedbackError('');
    feedbackMutation.mutate({
      requestReference: result.reference,
      payload: {
        email: email.trim(),
        type: feedbackType,
        message: feedbackMessage.trim(),
        attachments: feedbackFiles,
      },
    });
  };

  const statusLabel = result?.status.replaceAll('_', ' ');

  return (
    <section className="bg-surface py-12 sm:py-16">
      <div className="mx-auto max-w-2xl px-4 sm:px-6">
        <h1 className="text-3xl font-bold tracking-tight text-text">Track a service request</h1>
        <p className="mt-2 text-sm text-text-muted">Use the request reference and the email address used when submitting the request.</p>
        <Card className="mt-6">
          <form onSubmit={lookup} className="space-y-4">
            <FormField label="Request reference" required>
              <Input required value={reference} onChange={(event) => setReference(event.target.value)} />
            </FormField>
            <FormField label="Email address" required>
              <Input required type="email" value={email} onChange={(event) => setEmail(event.target.value)} />
            </FormField>
            {errorText && <Alert variant="danger" title="Could not find this request">{errorText}</Alert>}
            <Button type="submit" loading={refreshMutation.isPending}>Check status</Button>
          </form>
        </Card>

        {refreshMutation.isPending && <div className="flex justify-center py-8"><Spinner /></div>}
        {result && (
          <Card className="mt-6 space-y-4">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <p className="text-xs text-text-muted">Reference {result.reference}</p>
                <h2 className="mt-1 text-xl font-semibold text-text">{result.serviceName}</h2>
              </div>
              <Badge variant={result.status === 'delivered' ? 'success' : result.status === 'payment_failed' ? 'danger' : 'info'}>
                {statusLabel}
              </Badge>
            </div>
            <p className="text-sm text-text-muted">
              Payment: {result.payment.status} via {result.payment.provider === 'mpesa' ? 'M-Pesa' : 'Paystack'} — {formatMoney(result.payment.amountMinor, result.payment.currency)}
            </p>
            {result.canPay && result.payment.status !== 'paid' && (
              <div className="space-y-3 rounded border border-border p-4">
                <p className="text-sm text-text-muted">
                  Payment is required before the completed work can be delivered.
                </p>
                {result.payment.provider === 'mpesa' && (
                  <FormField label="M-Pesa phone number" required>
                    <Input
                      type="tel"
                      required
                      value={paymentPhone}
                      onChange={(event) => setPaymentPhone(event.target.value)}
                      placeholder="e.g. 2547..."
                    />
                  </FormField>
                )}
                <Button
                  type="button"
                  loading={paymentMutation.isPending}
                  onClick={() => {
                    setPaymentErrorText('');
                    paymentMutation.mutate({
                      reference: reference.trim(),
                      email: email.trim(),
                      phone: paymentPhone,
                    });
                  }}
                >
                  Pay now
                </Button>
                {paymentPromptSent && (
                  <Alert variant="success" title="Payment prompt sent">
                    Approve the M-Pesa prompt on your phone, then refresh this page to confirm payment.
                  </Alert>
                )}
                {paymentErrorText && (
                  <Alert variant="danger" title="Could not start payment">{paymentErrorText}</Alert>
                )}
              </div>
            )}
            {!result.canPay && result.payment.status !== 'paid' && (
              <p className="text-sm text-text-muted">
                Payment will be requested after your request has been assigned.
              </p>
            )}
            {result.payment.receipt && <p className="text-sm text-text-muted">Receipt: {result.payment.receipt}</p>}
            {result.payment.failureMessage && <Alert variant="warning" title="Payment not completed">{result.payment.failureMessage}</Alert>}
            <div className="border-t border-border pt-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h3 className="font-semibold text-text">Your request</h3>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  loading={refreshMutation.isPending}
                  onClick={() => refreshMutation.mutate({ reference: reference.trim(), email: email.trim() })}
                >
                  Refresh status
                </Button>
              </div>
              <p className="mt-2 whitespace-pre-line text-sm text-text-muted">{result.details}</p>
              {result.requestUrl && (
                <a className="mt-2 block break-all text-sm text-accent underline" href={result.requestUrl} target="_blank" rel="noreferrer">
                  Open your reference link
                </a>
              )}
              {result.requestAttachments.map((file) => (
                <a key={file.url} className="mt-2 block break-all text-sm text-accent underline" href={file.url} target="_blank" rel="noreferrer">
                  {file.filename}
                </a>
              ))}
              {result.canRequestMeeting && result.status === 'in_progress' && (
                <div className="mt-4 space-y-3 rounded border border-border p-4">
                  <p className="text-sm text-text-muted">
                    Request a meeting with the person assigned to your work.
                  </p>
                  <div className="flex flex-wrap gap-2">
                    <Button
                      type="button"
                      variant="outline"
                      loading={meetingMutation.isPending && meetingMutation.variables === 'live_session'}
                      onClick={() => {
                        setMeetingErrorText('');
                        setMeetingSuccessText('');
                        meetingMutation.mutate('live_session');
                      }}
                    >
                      Request live session
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      loading={meetingMutation.isPending && meetingMutation.variables === 'physical_meetup'}
                      onClick={() => {
                        setMeetingErrorText('');
                        setMeetingSuccessText('');
                        meetingMutation.mutate('physical_meetup');
                      }}
                    >
                      Request physical meetup
                    </Button>
                  </div>
                  {meetingSuccessText && <Alert variant="success" title="Request sent">{meetingSuccessText}</Alert>}
                  {meetingErrorText && <Alert variant="danger" title="Could not send request">{meetingErrorText}</Alert>}
                </div>
              )}
            </div>
            {result.status === 'delivered' && result.submission && (
              <div className="border-t border-border pt-4">
                <h3 className="font-semibold text-text">Completed work</h3>
                {result.submission.message && <p className="mt-2 whitespace-pre-line text-sm text-text-muted">{result.submission.message}</p>}
                {result.submission.url && <a className="mt-2 block break-all text-sm text-accent underline" href={result.submission.url} target="_blank" rel="noreferrer">Open deliverable</a>}
                {result.submission.attachments.map((file) => (
                  <a key={file.url} className="mt-2 block break-all text-sm text-accent underline" href={file.url} target="_blank" rel="noreferrer">{file.filename}</a>
                ))}
              </div>
            )}
            {result.feedback.length > 0 && (
              <div className="border-t border-border pt-4">
                <h3 className="font-semibold text-text">Your feedback</h3>
                <div className="mt-3 space-y-3">
                  {result.feedback.map((item) => (
                    <div key={item._id} className="rounded border border-border p-3">
                      <div className="flex flex-wrap justify-between gap-2">
                        <p className="font-medium capitalize text-text">{item.type.replaceAll('_', ' ')}</p>
                        <Badge variant={item.status === 'pending' ? 'warning' : 'info'}>{item.status.replaceAll('_', ' ')}</Badge>
                      </div>
                      <p className="mt-2 whitespace-pre-line text-sm text-text-muted">{item.message}</p>
                      {item.attachments.map((file) => (
                        <a key={file.url} className="mt-2 block break-all text-sm text-accent underline" href={file.url} target="_blank" rel="noreferrer">
                          {file.filename}
                        </a>
                      ))}
                      {item.adminResponse && <p className="mt-2 whitespace-pre-line text-sm text-text">Admin response: {item.adminResponse}</p>}
                    </div>
                  ))}
                </div>
              </div>
            )}
            {result.status === 'delivered' && (
              <form className="space-y-3 border-t border-border pt-4" onSubmit={submitFeedback}>
                <h3 className="font-semibold text-text">Review or request follow-up</h3>
                <FormField label="Feedback type" required>
                  <select
                    className="h-10 w-full rounded border border-border bg-surface px-3 text-sm text-text"
                    value={feedbackType}
                    onChange={(event) => setFeedbackType(event.target.value as 'review' | 'complaint' | 'redo')}
                  >
                    {!result.feedback.some((item) => item.type === 'review') && <option value="review">Leave a review</option>}
                    <option value="complaint">File a complaint</option>
                    <option value="redo">Request a redo</option>
                  </select>
                </FormField>
                <FormField label="Explain your feedback" required>
                  <Textarea
                    required
                    minLength={3}
                    maxLength={4000}
                    value={feedbackMessage}
                    onChange={(event) => setFeedbackMessage(event.target.value)}
                  />
                </FormField>
                <FormField label="Attach supporting files (optional; any file type, up to 10 files, 25 MB each)">
                  <input
                    className="block w-full text-sm text-text"
                    type="file"
                    multiple
                    onChange={(event) => {
                      const files = Array.from(event.currentTarget.files || []);
                      if (files.length > MAX_FILES) {
                        setFeedbackError(`Choose no more than ${MAX_FILES} files.`);
                        event.currentTarget.value = '';
                        return;
                      }
                      const oversized = files.find((file) => file.size > MAX_FILE_SIZE);
                      if (oversized) {
                        setFeedbackError(`${oversized.name} exceeds the 25 MB file limit.`);
                        event.currentTarget.value = '';
                        return;
                      }
                      setFeedbackFiles(files);
                      setFeedbackError('');
                    }}
                  />
                </FormField>
                {feedbackFiles.map((file) => <p key={`${file.name}-${file.lastModified}`} className="text-xs text-text-muted">{file.name}</p>)}
                {feedbackError && <Alert variant="danger" title="Feedback could not be submitted">{feedbackError}</Alert>}
                <Button type="submit" loading={feedbackMutation.isPending}>Submit feedback</Button>
              </form>
            )}
          </Card>
        )}
      </div>
    </section>
  );
}
