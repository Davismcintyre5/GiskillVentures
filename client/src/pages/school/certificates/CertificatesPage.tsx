import { Fragment, useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  downloadCertificatePdf,
  listCertificates,
  releaseCertificate,
  type CertificateRecord,
} from '@/api/school/certificates';
import { QUERY_KEYS } from '@/utils/constants';
import { useToast } from '@/hooks/useToast';
import { errorMessage } from '@/utils/errorMessage';
import { formatMoney } from '@/utils/formatMoney';
import { downloadBlob } from '@/utils/download';
import { Alert, Badge, Button, Card, EmptyState, Input, Spinner } from '@/components/ui';

export default function CertificatesPage() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [search, setSearch] = useState('');
  const [isDownloading, setIsDownloading] = useState<string | null>(null);
  const [expandedCertificateId, setExpandedCertificateId] = useState<string | null>(null);

  const {
    data: certificates,
    isLoading: isLoadingCertificates,
    isError: isCertificatesError,
    error: certificatesError,
  } = useQuery({
    queryKey: QUERY_KEYS.CERTIFICATES,
    queryFn: listCertificates,
  });
  const releaseMutation = useMutation({
    mutationFn: releaseCertificate,
    onSuccess: () => {
      toast({ title: 'Certificate released', message: 'The trainee has been notified.', variant: 'success' });
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.CERTIFICATES });
    },
    onError: (error) => toast({
      title: 'Could not release certificate',
      message: errorMessage(error),
      variant: 'danger',
    }),
  });

  const filteredCertificates = useMemo(() => {
    const records = certificates || [];
    if (!search.trim()) return records;
    const term = search.trim().toLowerCase();
    return records.filter((certificate: CertificateRecord) =>
      (certificate.certificateNo || '').toLowerCase().includes(term) ||
      (certificate.trainee?.name || '').toLowerCase().includes(term) ||
      (certificate.trainee?.admissionNumber || '').toLowerCase().includes(term) ||
      (certificate.course?.title || '').toLowerCase().includes(term)
    );
  }, [certificates, search]);

  const handleDownload = async (certificateId: string, certificateNo: string) => {
    setIsDownloading(certificateId);
    try {
      const pdf = await downloadCertificatePdf(certificateId);
      downloadBlob(pdf, `Certificate-${certificateNo}.pdf`);
    } catch (error) {
      toast({ title: 'Download failed', message: errorMessage(error), variant: 'danger' });
    } finally {
      setIsDownloading(null);
    }
  };

  if (isLoadingCertificates) return <div className="p-12 flex justify-center"><Spinner size="lg" /></div>;
  if (isCertificatesError) {
    return <div className="p-12"><Alert variant="danger" title="Certificates Error">{errorMessage(certificatesError)}</Alert></div>;
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-text">Certificates</h1>
          <p className="mt-1 text-sm text-text-muted">Review course completion, fees, and assessments before releasing certificates.</p>
        </div>
      </div>

      <Card className="overflow-hidden">
        <div className="border-b border-border p-5">
          <Input
            placeholder="Search by certificate, trainee, or course..."
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            className="max-w-sm"
          />
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[900px] text-left text-sm">
            <thead className="bg-surface-muted">
              <tr>
                <th className="px-5 py-3 font-medium text-text-muted">Certificate No.</th>
                <th className="px-5 py-3 font-medium text-text-muted">Trainee</th>
                <th className="px-5 py-3 font-medium text-text-muted">Course</th>
                <th className="px-5 py-3 font-medium text-text-muted text-right">Fee balance</th>
                <th className="px-5 py-3 font-medium text-text-muted">Issued</th>
                <th className="px-5 py-3 font-medium text-text-muted">Verification ID</th>
                <th className="px-5 py-3 font-medium text-text-muted">Status</th>
                <th className="px-5 py-3 text-right font-medium text-text-muted">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {filteredCertificates.map((certificate: CertificateRecord) => (
                <Fragment key={certificate._id}>
                <tr className="hover:bg-surface-muted">
                  <td className="px-5 py-3 font-mono text-xs font-medium text-text">{certificate.certificateNo}</td>
                  <td className="px-5 py-3">
                    <p className="font-medium text-text">{certificate.trainee?.name || 'Unknown'}</p>
                    <p className="text-xs text-text-muted">{certificate.trainee?.admissionNumber || '—'}</p>
                  </td>
                  <td className="px-5 py-3 text-text-muted">{certificate.course?.title || '—'}</td>
                  <td className="px-5 py-3 text-right font-mono">
                    <span className={certificate.feeSummary.balanceCents > 0 ? 'text-danger' : 'text-success'}>
                      {formatMoney(certificate.feeSummary.balanceCents)}
                    </span>
                  </td>
                  <td className="whitespace-nowrap px-5 py-3 text-text-muted">
                    {certificate.status === 'pending' || !certificate.issuedAt
                      ? 'Pending review'
                      : new Date(certificate.issuedAt).toLocaleDateString()}
                  </td>
                  <td className="px-5 py-3 font-mono text-xs text-text-muted">{certificate.verificationId}</td>
                  <td className="px-5 py-3">
                    <Badge variant={
                      certificate.status === 'issued' ? 'success' :
                      certificate.status === 'pending' ? 'warning' : 'danger'
                    }>
                      {certificate.status}
                    </Badge>
                  </td>
                  <td className="px-5 py-3 text-right">
                    <div className="flex justify-end gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => setExpandedCertificateId((current) =>
                          current === certificate._id ? null : certificate._id
                        )}
                      >
                        {expandedCertificateId === certificate._id ? 'Hide details' : 'Review details'}
                      </Button>
                      {certificate.status === 'pending' && (
                        <Button
                          variant="primary"
                          size="sm"
                          disabled={
                            certificate.feeSummary.balanceCents > 0 ||
                            expandedCertificateId !== certificate._id
                          }
                          title={
                            expandedCertificateId !== certificate._id
                              ? 'Review fee and assessment details before release'
                              : undefined
                          }
                          loading={releaseMutation.isPending && releaseMutation.variables === certificate._id}
                          onClick={() => releaseMutation.mutate(certificate._id)}
                        >
                          Release
                        </Button>
                      )}
                      {certificate.status === 'issued' && (
                        <Button
                          variant="outline"
                          size="sm"
                          loading={isDownloading === certificate._id}
                          onClick={() => handleDownload(certificate._id, certificate.certificateNo)}
                        >
                          Download PDF
                        </Button>
                      )}
                    </div>
                  </td>
                </tr>
                {expandedCertificateId === certificate._id && (
                  <tr className="bg-surface-muted/40">
                    <td colSpan={8} className="px-5 py-4">
                      <div className="grid gap-5 lg:grid-cols-2">
                        <section>
                          <h3 className="font-semibold text-text">Fee review</h3>
                          <dl className="mt-2 grid grid-cols-3 gap-3 text-sm">
                            <div>
                              <dt className="text-text-muted">Expected</dt>
                              <dd className="font-medium text-text">{formatMoney(certificate.feeSummary.expectedCents)}</dd>
                            </div>
                            <div>
                              <dt className="text-text-muted">Paid</dt>
                              <dd className="font-medium text-success">{formatMoney(certificate.feeSummary.paidCents)}</dd>
                            </div>
                            <div>
                              <dt className="text-text-muted">Balance</dt>
                              <dd className={`font-medium ${certificate.feeSummary.balanceCents > 0 ? 'text-danger' : 'text-success'}`}>
                                {formatMoney(certificate.feeSummary.balanceCents)}
                              </dd>
                            </div>
                          </dl>
                          {certificate.status === 'pending' && certificate.feeSummary.balanceCents > 0 && (
                            <p className="mt-3 text-sm text-danger">
                              Clear the outstanding fees before releasing this certificate.
                            </p>
                          )}
                        </section>
                        <section>
                          <h3 className="font-semibold text-text">Assessment review</h3>
                          {certificate.assessments.length === 0 ? (
                            <p className="mt-2 text-sm text-text-muted">No recorded assessments for this course.</p>
                          ) : (
                            <ul className="mt-2 space-y-3">
                              {certificate.assessments.map((assessment) => (
                                <li key={assessment._id} className="rounded border border-border p-3 text-sm">
                                  <div className="flex flex-wrap items-center justify-between gap-2">
                                    <span className="font-medium text-text">{assessment.title}</span>
                                    <Badge variant={assessment.passed ? 'success' : 'warning'}>
                                      {assessment.score === null
                                        ? 'Not scored'
                                        : `${assessment.score} / ${assessment.maxScore}`}
                                    </Badge>
                                  </div>
                                  <p className="mt-1 text-xs capitalize text-text-muted">{assessment.type}</p>
                                  {assessment.feedback && (
                                    <p className="mt-2 text-sm text-text-muted">{assessment.feedback}</p>
                                  )}
                                </li>
                              ))}
                            </ul>
                          )}
                        </section>
                      </div>
                    </td>
                  </tr>
                )}
                </Fragment>
              ))}
            </tbody>
          </table>
        </div>
        {filteredCertificates.length === 0 && (
          <EmptyState
            title={search ? 'No matching certificates' : 'No certificates yet'}
            description={search ? undefined : 'Completed courses automatically create certificates for admin review.'}
          />
        )}
      </Card>

    </div>
  );
}
