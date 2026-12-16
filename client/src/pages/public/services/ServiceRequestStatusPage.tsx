import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useMutation } from '@tanstack/react-query';
import { Alert, Badge, Button, Card, FormField, Input, Spinner } from '@/components/ui';
import { getPublicServiceRequestStatus, verifyPublicServicePayment } from '@/api/public/services';
import { errorMessage } from '@/utils/errorMessage';
import { formatMoney } from '@/utils/formatMoney';
import type { PublicServiceRequestStatus } from '@/types/services';

export default function ServiceRequestStatusPage() {
  const [searchParams] = useSearchParams();
  const [reference, setReference] = useState('');
  const [email, setEmail] = useState('');
  const [result, setResult] = useState<PublicServiceRequestStatus | null>(null);
  const [errorText, setErrorText] = useState('');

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
      setErrorText('');
    },
    onError: (lookupError: unknown) => {
      setResult(null);
      setErrorText(errorMessage(lookupError));
    },
  });

  const lookup = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    refreshMutation.mutate({ reference: reference.trim(), email: email.trim() });
  };

  const statusLabel = result?.status.replaceAll('_', ' ');

  return (
    <section className="bg-surface py-12 sm:py-16">
      <div className="mx-auto max-w-2xl px-4 sm:px-6">
        <h1 className="text-3xl font-bold tracking-tight text-text">Track a service request</h1>
        <p className="mt-2 text-sm text-text-muted">Use the request reference and the email address used at checkout.</p>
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
              <Badge variant={result.status === 'completed' ? 'success' : result.status === 'payment_failed' ? 'danger' : 'info'}>
                {statusLabel}
              </Badge>
            </div>
            <p className="text-sm text-text-muted">
              Payment: {result.payment.status} via {result.payment.provider === 'mpesa' ? 'M-Pesa' : 'Paystack'} — {formatMoney(result.payment.amountMinor, result.payment.currency)}
            </p>
            {result.payment.receipt && <p className="text-sm text-text-muted">Receipt: {result.payment.receipt}</p>}
            {result.payment.failureMessage && <Alert variant="warning" title="Payment not completed">{result.payment.failureMessage}</Alert>}
            {result.status === 'completed' && result.submission && (
              <div className="border-t border-border pt-4">
                <h3 className="font-semibold text-text">Completed work</h3>
                {result.submission.message && <p className="mt-2 whitespace-pre-line text-sm text-text-muted">{result.submission.message}</p>}
                {result.submission.url && <a className="mt-2 block break-all text-sm text-accent underline" href={result.submission.url} target="_blank" rel="noreferrer">Open deliverable</a>}
                {result.submission.attachments.map((file) => (
                  <a key={file.url} className="mt-2 block break-all text-sm text-accent underline" href={file.url} target="_blank" rel="noreferrer">{file.filename}</a>
                ))}
              </div>
            )}
          </Card>
        )}
      </div>
    </section>
  );
}
