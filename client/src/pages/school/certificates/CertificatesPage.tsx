import { useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { getTrainee, listTrainees } from '@/api/school/trainees';
import {
  downloadCertificatePdf,
  issueCertificate,
  listCertificates,
  type CertificateRecord,
} from '@/api/school/certificates';
import { QUERY_KEYS } from '@/utils/constants';
import { useToast } from '@/hooks/useToast';
import { errorMessage } from '@/utils/errorMessage';
import { downloadBlob } from '@/utils/download';
import { Alert, Badge, Button, Card, EmptyState, FormField, Input, Modal, Select, Spinner } from '@/components/ui';
import type { Trainee } from '@/types/school';

type CompletedEnrollmentOption = {
  status: string;
  course: { _id: string; title: string } | null;
};

type CompletedEnrollmentWithCourse = Omit<CompletedEnrollmentOption, 'course'> & {
  course: NonNullable<CompletedEnrollmentOption['course']>;
};

export default function CertificatesPage() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [search, setSearch] = useState('');
  const [selectedTraineeId, setSelectedTraineeId] = useState('');
  const [selectedCourseId, setSelectedCourseId] = useState('');
  const [isDownloading, setIsDownloading] = useState<string | null>(null);

  const {
    data: certificates,
    isLoading: isLoadingCertificates,
    isError: isCertificatesError,
    error: certificatesError,
  } = useQuery({
    queryKey: QUERY_KEYS.CERTIFICATES,
    queryFn: listCertificates,
  });
  const {
    data: traineesData,
    isLoading: isLoadingTrainees,
    isError: isTraineesError,
    error: traineesError,
  } = useQuery({
    queryKey: [...QUERY_KEYS.STUDENTS, 'certificate-options'],
    queryFn: () => listTrainees({ limit: 100 }),
  });
  const {
    data: traineeDetail,
    isLoading: isLoadingEnrollments,
    isError: isEnrollmentsError,
    error: enrollmentsError,
  } = useQuery({
    queryKey: ['certificate-enrollments', selectedTraineeId],
    queryFn: () => getTrainee(selectedTraineeId),
    enabled: Boolean(selectedTraineeId),
  });

  const trainees: Trainee[] = traineesData?.items || [];
  const traineeEnrollments = (traineeDetail?.enrollments || []) as CompletedEnrollmentOption[];
  const completedEnrollments = traineeEnrollments.filter(
    (enrollment): enrollment is CompletedEnrollmentWithCourse =>
      enrollment.status === 'completed' && enrollment.course !== null && Boolean(enrollment.course._id),
  );

  const issueMutation = useMutation({
    mutationFn: () => issueCertificate({ traineeId: selectedTraineeId, courseId: selectedCourseId }),
    onSuccess: () => {
      toast({ title: 'Certificate issued', variant: 'success' });
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.CERTIFICATES });
      setIsModalOpen(false);
      setSelectedTraineeId('');
      setSelectedCourseId('');
    },
    onError: (error) => toast({ title: 'Could not issue certificate', message: errorMessage(error), variant: 'danger' }),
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

  const handleIssue = () => {
    setSelectedTraineeId('');
    setSelectedCourseId('');
    setIsModalOpen(true);
  };

  const closeModal = () => {
    if (issueMutation.isPending) return;
    setIsModalOpen(false);
    setSelectedTraineeId('');
    setSelectedCourseId('');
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
          <p className="mt-1 text-sm text-text-muted">Issue course certificates and download issued copies.</p>
        </div>
        <Button variant="primary" onClick={handleIssue}>Issue Certificate</Button>
      </div>

      {isTraineesError && (
        <Alert variant="danger" title="Could not load trainees">{errorMessage(traineesError)}</Alert>
      )}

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
                <th className="px-5 py-3 font-medium text-text-muted">Issued</th>
                <th className="px-5 py-3 font-medium text-text-muted">Verification ID</th>
                <th className="px-5 py-3 font-medium text-text-muted">Status</th>
                <th className="px-5 py-3 text-right font-medium text-text-muted">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {filteredCertificates.map((certificate: CertificateRecord) => (
                <tr key={certificate._id} className="hover:bg-surface-muted">
                  <td className="px-5 py-3 font-mono text-xs font-medium text-text">{certificate.certificateNo}</td>
                  <td className="px-5 py-3">
                    <p className="font-medium text-text">{certificate.trainee?.name || 'Unknown'}</p>
                    <p className="text-xs text-text-muted">{certificate.trainee?.admissionNumber || '—'}</p>
                  </td>
                  <td className="px-5 py-3 text-text-muted">{certificate.course?.title || '—'}</td>
                  <td className="whitespace-nowrap px-5 py-3 text-text-muted">
                    {new Date(certificate.issuedAt).toLocaleDateString()}
                  </td>
                  <td className="px-5 py-3 font-mono text-xs text-text-muted">{certificate.verificationId}</td>
                  <td className="px-5 py-3">
                    <Badge variant={certificate.status === 'issued' ? 'success' : 'danger'}>
                      {certificate.status}
                    </Badge>
                  </td>
                  <td className="px-5 py-3 text-right">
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
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {filteredCertificates.length === 0 && (
          <EmptyState
            title={search ? 'No matching certificates' : 'No certificates issued'}
            description={search ? undefined : 'Completed course enrollments are eligible for a certificate.'}
          />
        )}
      </Card>

      <Modal open={isModalOpen} onClose={closeModal} title="Issue Certificate">
        <div className="space-y-4">
          <FormField label="Trainee" required>
            <Select
              value={selectedTraineeId}
              placeholder={isLoadingTrainees ? 'Loading trainees...' : '-- Select trainee --'}
              onChange={(event) => {
                setSelectedTraineeId(event.target.value);
                setSelectedCourseId('');
              }}
              options={trainees.map((trainee) => ({
                value: trainee._id,
                label: `${trainee.name} (${trainee.admissionNumber})`,
              }))}
            />
          </FormField>
          <FormField label="Completed course" required>
            <Select
              value={selectedCourseId}
              placeholder={
                !selectedTraineeId
                  ? 'Select a trainee first'
                  : isLoadingEnrollments
                    ? 'Loading completed courses...'
                    : '-- Select completed course --'
              }
              disabled={!selectedTraineeId || isLoadingEnrollments || completedEnrollments.length === 0}
              onChange={(event) => setSelectedCourseId(event.target.value)}
              options={completedEnrollments.map((enrollment) => ({
                value: enrollment.course._id,
                label: enrollment.course.title,
              }))}
            />
          </FormField>
          {isEnrollmentsError && (
            <Alert variant="danger" title="Could not load completed courses">{errorMessage(enrollmentsError)}</Alert>
          )}
          {selectedTraineeId && !isLoadingEnrollments && !isEnrollmentsError && completedEnrollments.length === 0 && (
            <p className="text-sm text-text-muted">This trainee has no completed courses eligible for certification.</p>
          )}
          <div className="flex justify-end gap-2 border-t border-border pt-4">
            <Button type="button" variant="ghost" onClick={closeModal}>Cancel</Button>
            <Button
              type="button"
              variant="primary"
              disabled={!selectedTraineeId || !selectedCourseId || isEnrollmentsError}
              loading={issueMutation.isPending}
              onClick={() => issueMutation.mutate()}
            >
              Issue Certificate
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
