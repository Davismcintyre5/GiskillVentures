import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { request } from '@/api/axios';
import { useSchool } from '@/hooks/useSchool';
import { formatMoney } from '@/utils/formatMoney';
import { ROUTES } from '@/utils/constants';
import { Card, Spinner, Badge, Button, Alert } from '@/components/ui';

interface DashboardData {
  activeCourses: any[];
  totalPaidCents: number;
  certificatesEarned: number;
}

export default function TraineeDashboardPage() {
  const { school } = useSchool();

  const { data, isLoading, isError, error } = useQuery({
    queryKey: ['trainee-dashboard'],
    queryFn: () => request<{ data: DashboardData }>({ url: '/trainee/dashboard', method: 'GET' }),
  });

  if (isLoading) {
    return <div className="flex items-center justify-center py-20"><Spinner size="lg" /></div>;
  }

  if (isError) {
    return (
      <div className="mx-auto max-w-xl py-20">
        <Alert variant="danger" title="Dashboard Error">
          {error instanceof Error ? error.message : 'Failed to load dashboard.'}
        </Alert>
      </div>
    );
  }

  const dashboard = data?.data;
  const activeCourses = dashboard?.activeCourses || [];

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-text">Welcome back!</h1>
          <p className="mt-1 text-sm text-text-muted">
            Here is an overview of your learning journey at {school?.name || 'the academy'}.
          </p>
        </div>
        <Link to={ROUTES.TRAINEE_COURSES}>
          <Button variant="primary">Go to My Courses</Button>
        </Link>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card className="p-6">
          <p className="text-sm font-medium text-text-muted">Active Courses</p>
          <p className="mt-2 text-3xl font-bold text-text">{activeCourses.length}</p>
        </Card>
        <Card className="p-6">
          <p className="text-sm font-medium text-text-muted">Certificates Earned</p>
          <p className="mt-2 text-3xl font-bold text-text">{dashboard?.certificatesEarned || 0}</p>
        </Card>
        <Card className="p-6">
          <p className="text-sm font-medium text-text-muted">Total Paid</p>
          <p className="mt-2 text-3xl font-bold text-text">
            {formatMoney(dashboard?.totalPaidCents || 0, school?.currency)}
          </p>
        </Card>
        <Card className="p-6">
          <p className="text-sm font-medium text-text-muted">Assignments & Quizzes</p>
          <p className="mt-2 text-sm text-text-muted">Complete work and view results.</p>
          <Link to={ROUTES.TRAINEE_WORK} className="text-xs text-primary hover:underline mt-2 inline-block">
            Open Work
          </Link>
        </Card>
      </div>

      <Card className="overflow-hidden">
        <div className="border-b border-border p-5">
          <h2 className="text-lg font-semibold text-text">Continue Learning</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-surface-muted">
              <tr>
                <th className="px-5 py-3 font-medium text-text-muted">Course</th>
                <th className="px-5 py-3 font-medium text-text-muted">Status</th>
                <th className="px-5 py-3 font-medium text-text-muted text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {activeCourses.length === 0 ? (
                <tr>
                  <td colSpan={3} className="px-5 py-8 text-center text-text-muted">
                    You are not enrolled in any active courses yet.
                  </td>
                </tr>
              ) : (
                activeCourses.map((enrollment) => (
                  <tr key={enrollment._id} className="hover:bg-surface-muted">
                    <td className="px-5 py-3">
                      <p className="font-medium text-text">{enrollment.course?.title}</p>
                    </td>
                    <td className="px-5 py-3">
                      <Badge variant="success">Active</Badge>
                    </td>
                    <td className="px-5 py-3 text-right">
                      <Link to={ROUTES.TRAINEE_COURSE(enrollment.course?._id)}>
                        <Button variant="outline" size="sm">Open</Button>
                      </Link>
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