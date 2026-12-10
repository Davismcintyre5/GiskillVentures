import { useState } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { getOfferLetterByRef, downloadOfferLetter } from '@/api/public/offerLetter';
import { downloadBlob } from '@/utils/download';
import { errorMessage } from '@/utils/errorMessage';
import { Card, Button, Input, FormField, Alert, Spinner } from '@/components/ui';

export default function OfferLetterPage() {
  const [searchParams] = useSearchParams();
  const [ref, setRef] = useState(searchParams.get('ref') || '');
  const [searchRef, setSearchRef] = useState(searchParams.get('ref') || '');
  const [isDownloading, setIsDownloading] = useState(false);

  const { data, isLoading, isError, error } = useQuery({
    queryKey: ['offerLetter', searchRef],
    queryFn: () => getOfferLetterByRef(searchRef),
    enabled: !!searchRef,
    retry: 0,
  });

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (ref.trim()) {
      setSearchRef(ref.trim());
    }
  };

  const handleDownload = async () => {
    if (!data?.referenceNumber) return;
    setIsDownloading(true);
    try {
      const blob = await downloadOfferLetter(data.referenceNumber);
      downloadBlob(blob, `Offer-Letter-${data.referenceNumber.replace(/\//g, '-')}.pdf`);
    } catch (err) {
      console.error('Download failed', err);
    } finally {
      setIsDownloading(false);
    }
  };

  return (
    <section className="bg-surface py-16 sm:py-24 min-h-[70vh]">
      <div className="mx-auto max-w-md px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold text-text mb-2">Download Offer Letter</h1>
          <p className="text-sm text-text-muted">
            Enter your Reference Number to download your official Letter of Offer.
          </p>
        </div>

        <Card className="p-6">
          <form onSubmit={handleSearch} className="flex flex-col gap-4 mb-6">
            <FormField label="Reference Number" htmlFor="ref" required>
              <Input 
                id="ref"
                placeholder="e.g. REF/GSV0001" 
                value={ref}
                onChange={(e) => setRef(e.target.value)}
                className="uppercase"
              />
            </FormField>
            <Button type="submit" variant="primary" disabled={!ref.trim()} loading={isLoading && !!searchRef}>
              Find My Offer Letter
            </Button>
          </form>

          {isLoading && searchRef && (
            <div className="flex justify-center py-4">
              <Spinner />
            </div>
          )}

          {isError && (
            <Alert variant="danger" title="Not Found">
              {errorMessage(error) || 'We could not find an offer letter with that Reference Number.'}
            </Alert>
          )}

          {data && !isLoading && (
            <div className="rounded-lg border border-success/30 bg-success/5 p-4 text-center space-y-4">
              <div>
                <p className="text-sm font-medium text-success mb-1">Offer Letter Found</p>
                <p className="text-sm text-text mb-4">
                  Dear {data.name}, your offer for <strong>{data.courseName}</strong> is ready.
                </p>
              </div>
              
              <Button variant="accent" onClick={handleDownload} loading={isDownloading} className="w-full">
                Download PDF
              </Button>

              <div className="pt-4 border-t border-border mt-4">
                <p className="text-sm text-text-muted mb-3">Ready to accept this offer?</p>
                <Link to={`/admit-online?ref=${data.referenceNumber}`}>
                  <Button variant="primary" className="w-full">
                    Admit Online Now
                  </Button>
                </Link>
              </div>
            </div>
          )}
        </Card>
      </div>
    </section>
  );
}