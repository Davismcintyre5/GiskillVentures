import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { getMyCertificates, downloadMyCertificate } from '@/api/student/certificates';
import { getMyProgress } from '@/api/student/progress';
import { ROUTES } from '@/utils/constants';
import { Link } from 'react-router-dom';
import { useToast } from '@/hooks/useToast';
import { errorMessage } from '@/utils/errorMessage';
import { downloadBlob } from '@/utils/download';
import { Card, Spinner, Badge, Alert, EmptyState, Button } from '@/components/ui';

export default function MyCertificatesPage() {
  const { toast } = useToast();
  const [downloadingId, setDownloadingId] = useState<string | null>(null);

  const { data, isLoading, isError, error } = useQuery({
    queryKey: ['trainee-certificates'],
    queryFn: getMyCertificates,
  });

  const { data: progress, isLoading: loadingProgress, isError: progressError } = useQuery({
    queryKey: ['trainee-progress'],
    queryFn: getMyProgress,
  });

  const handleDownload = async (cert: any) => {
    setDownloadingId(cert._id);
    try {
      const blob = await downloadMyCertificate(cert._id);
      downloadBlob(blob, `Certificate-${cert.certificateNo}.pdf`);
    } catch (err) {
      toast({ title: 'Download failed', message: errorMessage(err), variant: 'danger' });
    } finally {
      setDownloadingId(null);
    }
  };

  if (isLoading || loadingProgress) return <div className="p-12 flex justify-center"><Spinner size="lg" /></div>;
  if (isError) return <div className="p-12"><Alert variant="danger" title="Error">{error instanceof Error ? error.message : 'Failed to load'}</Alert></div>;

  const certificates = data || [];
  const ongoingCourses = progress?.courses || [];
  const issuedCourseIds = new Set(
    certificates
      .filter((certificate: any) => certificate.status === 'issued')
      .map((certificate: any) => String(certificate.course?._id || certificate.course)),
  );

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-text">My Certificates</h1>
        <p className="mt-1 text-sm text-text-muted">
          Track progress toward certificates and download certificates you have earned.
        </p>
      </div>

      <section className="space-y-3">
        <h2 className="text-lg font-semibold text-text">Course progress</h2>
        {progressError ? (
          <Alert variant="danger" title="Progress unavailable">
            Could not load course progress.
          </Alert>
        ) : ongoingCourses.length === 0 ? (
          <Card><EmptyState title="No courses in progress" description="Enroll in a course to start working toward a certificate." /></Card>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {ongoingCourses.map((course: any) => {
              const certificateIssued = issuedCourseIds.has(String(course.courseId));
              const courseCompleted = course.status === 'completed' || certificateIssued;
              const percent = certificateIssued ? 100 : course.percent;
              return (
                <Card key={course.courseId} className="p-5">
                  <div className="flex items-start justify-between gap-3">
                    <h3 className="font-semibold text-text">{course.title}</h3>
                    <Badge variant={courseCompleted ? 'success' : 'info'}>
                      {certificateIssued ? 'Completed' : `${course.percent}%`}
                    </Badge>
                  </div>
                  <p className="mt-2 text-sm text-text-muted">
                    {course.completedLessons} of {course.totalLessons} lessons completed
                  </p>
                  <div
                    className="mt-3 h-2 w-full overflow-hidden rounded-full bg-surface-muted ring-1 ring-inset ring-border"
                    role="progressbar"
                    aria-label={`${course.title} certificate progress`}
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-valuenow={percent}
                  >
                    <div
                      className="h-full bg-primary transition-all dark:bg-sky-400"
                      style={{ width: `${percent}%` }}
                    />
                  </div>
                  <p className="mt-2 text-xs text-text-muted">
                    {certificateIssued
                      ? 'Course completed. Your certificate is available to download below.'
                      : courseCompleted
                        ? 'Course completed. Your certificate is pending admin review.'
                        : 'Complete all lessons to earn your certificate.'}
                  </p>
                  {courseCompleted ? (
                    <Button variant="outline" size="sm" disabled className="mt-4">
                      {certificateIssued ? 'Completed' : 'Pending review'}
                    </Button>
                  ) : (
                    <Link to={ROUTES.TRAINEE_COURSE(course.courseId)} className="mt-4 inline-block">
                      <Button variant="outline" size="sm">Continue course</Button>
                    </Link>
                  )}
                </Card>
              );
            })}
          </div>
        )}
      </section>

      <section className="space-y-3">
        <h2 className="text-lg font-semibold text-text">Earned certificates</h2>
        {certificates.length === 0 ? (
          <Card>
            <EmptyState
              title="No released certificates yet"
              description="Certificates appear here after admin review and approval."
            />
          </Card>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {certificates.map((cert: any) => (
              <Card key={cert._id} className="p-5 flex flex-col">
                <div className="flex items-start justify-between mb-3">
                  <div>
                    <h3 className="text-lg font-semibold text-text">{cert.course?.title || 'Certificate'}</h3>
                    <p className="text-xs font-mono text-text-muted mt-1">{cert.certificateNo}</p>
                  </div>
                  <Badge variant={cert.status === 'issued' ? 'success' : 'danger'}>{cert.status}</Badge>
                </div>
                <p className="text-sm text-text-muted mb-4">
                  Issued: {new Date(cert.issuedAt).toLocaleDateString()}
                </p>
                {cert.status === 'issued' && (
                  <Button
                    variant="primary"
                    loading={downloadingId === cert._id}
                    onClick={() => handleDownload(cert)}
                    className="mt-auto"
                  >
                    Download Certificate
                  </Button>
                )}
              </Card>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}