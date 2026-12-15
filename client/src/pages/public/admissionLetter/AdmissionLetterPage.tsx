import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { downloadAdmissionLetter } from '@/api/public/admitOnline';
import { downloadBlob } from '@/utils/download';
import { errorMessage } from '@/utils/errorMessage';
import { Alert, Button, Card } from '@/components/ui';

export default function AdmissionLetterPage() {
  const [searchParams] = useSearchParams();
  const referenceNumber = searchParams.get('ref')?.trim() || '';
  const [isDownloading, setIsDownloading] = useState(false);
  const [downloadError, setDownloadError] = useState('');

  const handleDownload = async () => {
    if (!referenceNumber) return;

    setIsDownloading(true);
    setDownloadError('');
    try {
      const pdf = await downloadAdmissionLetter(referenceNumber);
      const safeReference = referenceNumber.replace(/[^a-z0-9-]/gi, '-');
      downloadBlob(pdf, `Admission-Letter-${safeReference}.pdf`);
    } catch (error) {
      setDownloadError(errorMessage(error));
    } finally {
      setIsDownloading(false);
    }
  };

  return (
    <section className="bg-surface py-16 sm:py-24">
      <div className="mx-auto max-w-xl px-4 sm:px-6 lg:px-8">
        <Card className="space-y-4 p-6 text-center">
          <h1 className="text-2xl font-bold text-text">Your admission letter</h1>
          <p className="text-sm text-text-muted">
            Download the official admission letter using the secure link from your email.
          </p>
          {!referenceNumber ? (
            <Alert variant="danger" title="Invalid link">
              This link is missing its admission reference number.
            </Alert>
          ) : (
            <Button
              variant="primary"
              loading={isDownloading}
              onClick={handleDownload}
            >
              Download admission letter
            </Button>
          )}
          {downloadError && <Alert variant="danger" title="Download failed">{downloadError}</Alert>}
        </Card>
      </div>
    </section>
  );
}
