import { useState, type FormEvent } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useSearchParams } from 'react-router-dom';
import { verifyCertificate } from '@/api/public/certificates';
import { Alert, Badge, Button, Card, FormField, Input } from '@/components/ui';
import { errorMessage } from '@/utils/errorMessage';

export default function VerifyCertificatePage() {
  const [searchParams] = useSearchParams();
  const initialVerificationId = searchParams.get('verificationId')?.trim() || '';
  const [verificationId, setVerificationId] = useState(initialVerificationId);
  const [submittedId, setSubmittedId] = useState(initialVerificationId);

  const { data, isLoading, isError, error } = useQuery({
    queryKey: ['public-certificate-verification', submittedId],
    queryFn: () => verifyCertificate(submittedId),
    enabled: Boolean(submittedId),
    retry: false,
  });

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const id = verificationId.trim();
    if (id) setSubmittedId(id);
  };

  return (
    <section className="min-h-[70vh] bg-surface py-16 sm:py-24">
      <div className="mx-auto max-w-xl px-4 sm:px-6 lg:px-8">
        <div className="mb-8 text-center">
          <h1 className="text-3xl font-bold text-text">Verify a certificate</h1>
          <p className="mt-2 text-sm text-text-muted">
            Enter the verification ID printed on the certificate to confirm it was issued by Giskill Ventures.
          </p>
        </div>

        <Card className="space-y-5 p-6">
          <form onSubmit={handleSubmit} className="space-y-4">
            <FormField label="Certificate verification ID" htmlFor="verificationId" required>
              <Input
                id="verificationId"
                value={verificationId}
                onChange={(event) => setVerificationId(event.target.value)}
                placeholder="Enter verification ID"
                autoComplete="off"
                required
              />
            </FormField>
            <Button type="submit" className="w-full" disabled={!verificationId.trim()} loading={isLoading}>
              Verify certificate
            </Button>
          </form>

          {isError && (
            <Alert variant="danger" title="Verification unavailable">
              {errorMessage(error)}
            </Alert>
          )}

          {data && !data.valid && (
            <Alert variant="danger" title="Certificate not verified">
              No released certificate matches this verification ID. Check the ID and try again.
            </Alert>
          )}

          {data?.valid && data.certificate && (
            <div className="rounded-lg border border-success/30 bg-success/5 p-5">
              <div className="flex items-center justify-between gap-3">
                <h2 className="font-semibold text-success">Certificate verified</h2>
                <Badge variant="success">Valid</Badge>
              </div>
              <dl className="mt-4 grid gap-3 text-sm sm:grid-cols-2">
                <div>
                  <dt className="text-text-muted">Recipient</dt>
                  <dd className="font-medium text-text">{data.certificate.recipientName}</dd>
                </div>
                <div>
                  <dt className="text-text-muted">Course</dt>
                  <dd className="font-medium text-text">{data.certificate.courseTitle}</dd>
                </div>
                <div>
                  <dt className="text-text-muted">Certificate number</dt>
                  <dd className="font-mono text-text">{data.certificate.certificateNo}</dd>
                </div>
                <div>
                  <dt className="text-text-muted">Issued</dt>
                  <dd className="text-text">
                    {data.certificate.issuedAt
                      ? new Date(data.certificate.issuedAt).toLocaleDateString()
                      : '—'}
                  </dd>
                </div>
              </dl>
            </div>
          )}
        </Card>
      </div>
    </section>
  );
}
