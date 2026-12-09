import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { getAnalytics } from '@/api/school/analytics';
import { formatMoney } from '@/utils/formatMoney';
import { QUERY_KEYS, ROUTES } from '@/utils/constants';
import { Card, Spinner, Badge, Button, Alert } from '@/components/ui';
import { useSchool } from '@/hooks/useSchool';

export default function DashboardPage() {
  const { school } = useSchool();

  const { data, isLoading, isError, error } = useQuery({
    queryKey: QUERY_KEYS.ANALYTICS,
    queryFn: getAnalytics,
    staleTime: 5 * 60 * 1000, // 5 minutes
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
        <Alert variant="danger" title="Dashboard Error">
          {error instanceof Error ? error.message : 'Failed to load analytics.'}
        </Alert>
      </div>
    );
  }

  const { totalTrainees, totalCourses, totalEnrollments, totalRevenueCents, recentEnrollments } = data || {};

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-text">Dashboard</h1>
          <p className="mt-1 text-sm text-text-muted">
            Welcome back to {school?.name || 'the dashboard'}.
          </p>
        </div>
        <Link to={ROUTES.SCHOOL_TRAINEES}>
          <Button variant="primary">Manage Trainees</Button>
        </Link>
      </div>

      {/* KPI Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card className="p-6">
          <p className="text-sm font-medium text-text-muted">Total Revenue</p>
          <p className="mt-2 text-3xl font-bold text-text">
            {formatMoney(totalRevenueCents || 0, school?.currency)}
          </p>
        </Card>
        <Card className="p-6">
          <p className="text-sm font-medium text-text-muted">Active Trainees</p>
          <p className="mt-2 text-3xl font-bold text-text">{totalTrainees || 0}</p>
        </Card>
        <Card className="p-6">
          <p className="text-sm font-medium text-text-muted">Published Courses</p>
          <p className="mt-2 text-3xl font-bold text-text">{totalCourses || 0}</p>
        </Card>
        <Card className="p-6">
          <p className="text-sm font-medium text-text-muted">Total Enrollments</p>
          <p className="mt-2 text-3xl font-bold text-text">{totalEnrollments || 0}</p>
        </Card>
      </div>

      {/* Recent Enrollments Table */}
      <Card className="overflow-hidden">
        <div className="border-b border-border p-5">
          <h2 className="text-lg font-semibold text-text">Recent Enrollments</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-surface-muted">
              <tr>
                <th className="px-5 py-3 font-medium text-text-muted">Trainee</th>
                <th className="px-5 py-3 font-medium text-text-muted">Course</th>
                <th className="px-5 py-3 font-medium text-text-muted">Status</th>
                <th className="px-5 py-3 font-medium text-text-muted">Date</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {recentEnrollments?.length === 0 ? (
                <tr>
                  <td colSpan={4} className="px-5 py-8 text-center text-text-muted">
                    No recent enrollments found.
                  </td>
                </tr>
              ) : (
                recentEnrollments?.map((enrollment) => (
                  <tr key={enrollment._id} className="hover:bg-surface-muted">
                    <td className="px-5 py-3 text-text">
                      {typeof enrollment.trainee === 'object' ? enrollment.trainee.name : 'Unknown'}
                    </td>
                    <td className="px-5 py-3 text-text">
                      {typeof enrollment.course === 'object' ? enrollment.course.title : 'Unknown'}
                    </td>
                    <td className="px-5 py-3">
                      <Badge variant={enrollment.status === 'active' ? 'success' : 'default'}>
                        {enrollment.status}
                      </Badge>
                    </td>
                    <td className="px-5 py-3 text-text-muted">
                      {new Date(enrollment.enrolledAt).toLocaleDateString()}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}