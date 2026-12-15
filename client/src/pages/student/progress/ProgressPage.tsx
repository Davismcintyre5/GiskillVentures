import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { getMyProgress } from '@/api/student/progress';
import { ROUTES } from '@/utils/constants';
import { Card, Spinner, Badge, Alert, EmptyState, Button } from '@/components/ui';

export default function ProgressPage() {
  const { data, isLoading, isError, error } = useQuery({
    queryKey: ['trainee-progress'],
    queryFn: getMyProgress,
  });

  if (isLoading) return <div className="p-12 flex justify-center"><Spinner size="lg" /></div>;
  if (isError) return <div className="p-12"><Alert variant="danger" title="Error">{error instanceof Error ? error.message : 'Failed to load'}</Alert></div>;

  const progress = data || { overallPercent: 0, totals: {}, courses: [] };

  return (
    <div className="space-y-6 max-w-full overflow-hidden">
      <div>
        <h1 className="text-2xl font-bold text-text">My Progress</h1>
        <p className="mt-1 text-sm text-text-muted">Track how far you've come across your courses.</p>
      </div>

      <Card className="p-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-sm font-medium text-text-muted">Overall Completion</p>
            <p className="mt-1 text-3xl font-bold text-text">{progress.overallPercent}%</p>
          </div>
          <div className="grid grid-cols-2 gap-4 text-sm sm:grid-cols-4">
            <div>
              <p className="text-text-muted">Lessons</p>
              <p className="font-semibold text-text">{progress.totals?.completedLessons || 0} / {progress.totals?.totalLessons || 0}</p>
            </div>
            <div>
              <p className="text-text-muted">Quizzes</p>
              <p className="font-semibold text-text">{progress.totals?.quizzes || 0}</p>
            </div>
            <div>
              <p className="text-text-muted">Assignments</p>
              <p className="font-semibold text-text">{progress.totals?.submissions || 0}</p>
            </div>
          </div>
        </div>
        <div className="mt-4 h-2 w-full overflow-hidden rounded-full bg-surface-muted ring-1 ring-inset ring-border">
          <div
            className="h-full bg-primary transition-all dark:bg-sky-400"
            style={{ width: `${progress.overallPercent}%` }}
          />
        </div>
      </Card>

      {progress.courses.length === 0 ? (
        <Card><EmptyState title="No courses" description="You are not enrolled in any courses." /></Card>
      ) : (
        <div className="space-y-4">
          {progress.courses.map((c: any) => (
            <Card key={c.courseId} className="p-5">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <h3 className="font-semibold text-text">{c.title}</h3>
                  <p className="text-xs text-text-muted mt-1">
                    {c.completedLessons} of {c.totalLessons} lessons completed
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <Badge variant={c.percent >= 100 ? 'success' : c.percent > 0 ? 'info' : 'default'}>
                    {c.status === 'completed' ? '100% complete' : `${c.percent}%`}
                  </Badge>
                  <Link to={ROUTES.TRAINEE_COURSE(c.courseId)}>
                    <Button variant="outline" size="sm">Open Course</Button>
                  </Link>
                </div>
              </div>
              <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-surface-muted ring-1 ring-inset ring-border">
                <div
                  className="h-full bg-primary transition-all dark:bg-sky-400"
                  style={{ width: `${c.percent}%` }}
                />
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}