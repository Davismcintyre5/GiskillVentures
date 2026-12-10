import { useState } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { getTrainee, enrollTrainee, downloadTraineeAdmissionLetter } from '@/api/school/trainees';
import { listCourses } from '@/api/school/courses';
import { QUERY_KEYS, ROUTES } from '@/utils/constants';
import { useToast } from '@/hooks/useToast';
import { errorMessage } from '@/utils/errorMessage';
import { Avatar, Card, Button, Spinner, Badge, Select } from '@/components/ui';
import { downloadBlob } from '@/utils/download';

export default function TraineeDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { toast } = useToast();
  const qc = useQueryClient();
  const [enrollCourseId, setEnrollCourseId] = useState('');

  const { data: detail, isLoading } = useQuery({
    queryKey: ['trainee', id],
    queryFn: () => getTrainee(id as string),
    enabled: !!id,
  });

  const { data: coursesResponse } = useQuery({
    queryKey: QUERY_KEYS.COURSES,
    queryFn: () => listCourses(),
  });

  const courses = coursesResponse?.items || (Array.isArray(coursesResponse) ? coursesResponse : []);

  const enrollMutation = useMutation({
    mutationFn: ({ courseId }: { courseId: string }) => enrollTrainee(id as string, courseId),
    onSuccess: () => {
      toast({ title: 'Enrolled successfully', variant: 'success' });
      qc.invalidateQueries({ queryKey: ['trainee', id] });
      setEnrollCourseId('');
    },
    onError: (err) => toast({ title: 'Failed to enroll', message: errorMessage(err), variant: 'danger' }),
  });

  const admissionLetterMutation = useMutation({
    mutationFn: () => downloadTraineeAdmissionLetter(id as string),
    onSuccess: (pdf) => {
      const admissionNumber = detail?.trainee.admissionNumber || 'trainee';
      const safeAdmissionNumber = admissionNumber.replace(/[^a-z0-9-]/gi, '-');
      downloadBlob(pdf, `Admission-Letter-${safeAdmissionNumber}.pdf`);
    },
    onError: (err) => toast({
      title: 'Could not download admission letter',
      message: errorMessage(err),
      variant: 'danger',
    }),
  });

  if (isLoading) return <div className="p-12 flex justify-center"><Spinner size="lg" /></div>;
  if (!detail) return <div className="p-12 text-center text-text-muted">Trainee not found</div>;

  const { trainee, enrollments } = detail;

  return (
    <div className="max-w-4xl space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <Link to={ROUTES.SCHOOL_TRAINEES} className="text-sm text-text-muted hover:text-text mb-2 inline-block">
            ← Back to Trainees
          </Link>
          <div className="flex items-center gap-3">
            <Avatar src={trainee.photoUrl} name={trainee.name} size="lg" />
            <div>
              <h1 className="text-2xl font-bold text-text">{trainee.name}</h1>
              <p className="text-sm font-mono text-text-muted mt-1">{trainee.admissionNumber}</p>
            </div>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          {detail.admissionLetterAvailable && (
            <Button
              variant="outline"
              loading={admissionLetterMutation.isPending}
              onClick={() => admissionLetterMutation.mutate()}
            >
              Download Admission Letter
            </Button>
          )}
          <Button variant="outline" onClick={() => navigate(`/school/trainees/${id}/edit`)}>
            Edit Profile
          </Button>
        </div>
      </div>

      <div className="grid gap-6 md:grid-cols-3">
        <Card className="p-6 md:col-span-1">
          <h2 className="text-lg font-semibold text-text mb-4">Profile</h2>
          <dl className="space-y-3 text-sm">
            <div>
              <dt className="text-text-muted text-xs uppercase tracking-wider">Admission No.</dt>
              <dd className="font-mono font-medium text-text bg-surface-muted px-2 py-1 rounded inline-block mt-1">
                {trainee.admissionNumber}
              </dd>
            </div>
            <div>
              <dt className="text-text-muted text-xs uppercase tracking-wider">National ID</dt>
              <dd className="font-mono text-text mt-1">
                {trainee.idNumber || '—'}
              </dd>
            </div>
            <div>
              <dt className="text-text-muted text-xs uppercase tracking-wider">Email</dt>
              <dd className="font-medium text-text mt-1">{trainee.email}</dd>
            </div>
            <div>
              <dt className="text-text-muted text-xs uppercase tracking-wider">Phone</dt>
              <dd className="font-medium text-text mt-1">{trainee.phone}</dd>
            </div>
            <div>
              <dt className="text-text-muted text-xs uppercase tracking-wider">Gender</dt>
              <dd className="font-medium text-text capitalize mt-1">{trainee.gender || '—'}</dd>
            </div>
            <div>
              <dt className="text-text-muted text-xs uppercase tracking-wider">Enrolled On</dt>
              <dd className="font-medium text-text mt-1">
                {trainee.admissionDate ? new Date(trainee.admissionDate).toLocaleDateString() : '—'}
              </dd>
            </div>
            <div>
              <dt className="text-text-muted text-xs uppercase tracking-wider">Status</dt>
              <dd className="mt-1">
                <Badge variant={trainee.isActive ? 'success' : 'danger'}>
                  {trainee.isActive ? 'Active' : 'Inactive'}
                </Badge>
              </dd>
            </div>
          </dl>
        </Card>

        <Card className="p-6 md:col-span-2">
          <h2 className="text-lg font-semibold text-text mb-4">Enrollments</h2>
          
          <div className="mb-6 rounded-lg border border-border bg-surface-muted p-4">
            <p className="text-sm font-medium text-text mb-2">Enroll in New Course</p>
            <div className="flex flex-col gap-2 sm:flex-row">
              <Select 
                className="flex-1"
                placeholder="Select course"
                value={enrollCourseId}
                onChange={(e) => setEnrollCourseId(e.target.value)}
                options={courses.map((c: any) => ({ value: c._id, label: c.title }))}
              />
              <Button 
                variant="primary" 
                disabled={!enrollCourseId || enrollMutation.isPending}
                loading={enrollMutation.isPending}
                onClick={() => enrollMutation.mutate({ courseId: enrollCourseId })}
              >
                Enroll
              </Button>
            </div>
          </div>

          {enrollments.length === 0 ? (
            <p className="text-sm text-text-muted text-center py-6">Not enrolled in any courses.</p>
          ) : (
            <div className="space-y-3">
              {enrollments.map((e: any) => (
                <div key={e._id} className="flex items-center justify-between rounded-lg border border-border p-4">
                  <div>
                    <p className="font-medium text-text">{e.course?.title || 'Unknown Course'}</p>
                    <p className="text-xs text-text-muted">
                      Enrolled: {new Date(e.enrolledAt).toLocaleDateString()}
                    </p>
                  </div>
                  <Badge variant={e.status === 'active' ? 'success' : 'default'}>
                    {e.status}
                  </Badge>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}