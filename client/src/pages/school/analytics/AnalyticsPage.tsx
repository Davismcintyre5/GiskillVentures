import { useQuery } from '@tanstack/react-query';
import { getAnalytics } from '@/api/school/analytics';
import { Alert, Badge, Card, EmptyState, Spinner } from '@/components/ui';
import { useSchool } from '@/hooks/useSchool';
import { formatMoney } from '@/utils/formatMoney';
import { QUERY_KEYS } from '@/utils/constants';
import type { Enrollment } from '@/types/school';

const getTraineeName = (trainee: Enrollment['trainee']) =>
  typeof trainee === 'object' && trainee ? trainee.name : 'Unknown trainee';

const getCourseTitle = (course: Enrollment['course']) =>
  typeof course === 'object' && course ? course.title : 'Unknown course';

export default function AnalyticsPage() {
  const { school } = useSchool();
  const { data, isLoading, isError, error } = useQuery({
    queryKey: QUERY_KEYS.ANALYTICS,
    queryFn: getAnalytics,
    staleTime: 5 * 60 * 1000,
  });

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-20">
        <Spinner size="lg" />
      </div>
    );
  }

  if (isError) {
    return (
      <div className="mx-auto max-w-xl py-20">
        <Alert variant="danger" title="Analytics Error">
          {error instanceof Error ? error.message : 'Failed to load analytics.'}
        </Alert>
      </div>
    );
  }

  const metrics = [
    { label: 'Total Revenue', value: formatMoney(data?.totalRevenueCents ?? 0, school?.currency) },
    { label: 'Active Trainees', value: data?.totalTrainees ?? 0 },
    { label: 'Published Courses', value: data?.totalCourses ?? 0 },
    { label: 'Active Enrollments', value: data?.totalEnrollments ?? 0 },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-text">Analytics</h1>
        <p className="mt-1 text-sm text-text-muted">
          An overview of revenue, learners, courses, and recent enrollments.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {metrics.map((metric) => (
          <Card key={metric.label} className="p-6">
            <p className="text-sm font-medium text-text-muted">{metric.label}</p>
            <p className="mt-2 text-3xl font-bold text-text">{metric.value}</p>
          </Card>
        ))}
      </div>

      <Card className="overflow-hidden p-0">
        <div className="border-b border-border p-5">
          <h2 className="text-lg font-semibold text-text">Recent Enrollments</h2>
          <p className="mt-1 text-sm text-text-muted">The latest enrollment activity.</p>
        </div>
        {data?.recentEnrollments.length ? (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-surface-muted">
                <tr>
                  <th className="px-5 py-3 font-medium text-text-muted">Trainee</th>
                  <th className="px-5 py-3 font-medium text-text-muted">Course</th>
                  <th className="px-5 py-3 font-medium text-text-muted">Status</th>
                  <th className="px-5 py-3 font-medium text-text-muted">Enrolled</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {data.recentEnrollments.map((enrollment) => (
                  <tr key={enrollment._id} className="hover:bg-surface-muted">
                    <td className="px-5 py-3 text-text">{getTraineeName(enrollment.trainee)}</td>
                    <td className="px-5 py-3 text-text">{getCourseTitle(enrollment.course)}</td>
                    <td className="px-5 py-3">
                      <Badge variant={enrollment.status === 'active' ? 'success' : 'default'}>
                        {enrollment.status}
                      </Badge>
                    </td>
                    <td className="px-5 py-3 text-text-muted">
                      {new Date(enrollment.enrolledAt).toLocaleDateString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <EmptyState title="No enrollments yet" description="Enrollment activity will appear here." />
        )}
      </Card>
    </div>
  );
}
