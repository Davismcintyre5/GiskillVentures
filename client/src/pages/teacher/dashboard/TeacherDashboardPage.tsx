import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { request } from '@/api/axios';
import { useSchool } from '@/hooks/useSchool';
import { ROUTES } from '@/utils/constants';
import { Card, Spinner, Button, Alert } from '@/components/ui';

interface DashboardData {
  totalCourses: number;
  pendingGrading: number;
  upcomingSessions: number;
  courses: any[];
}

export default function TeacherDashboardPage() {
  const { school } = useSchool();

  const { data, isLoading, isError, error } = useQuery({
    queryKey: ['teacher-dashboard'],
    queryFn: () => request<{ data: DashboardData }>({ url: '/teacher/dashboard', method: 'GET' }),
  });

  if (isLoading) return <div className="p-12 flex justify-center"><Spinner size="lg" /></div>;
  if (isError) return <div className="p-12"><Alert variant="danger" title="Error">{error instanceof Error ? error.message : 'Failed to load'}</Alert></div>;

  const dashboard = data?.data;
  const courses = dashboard?.courses || [];

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-text">Trainer Dashboard</h1>
          <p className="mt-1 text-sm text-text-muted">Welcome back to {school?.name || 'the academy'}.</p>
        </div>
        <Link to={ROUTES.TEACHER_COURSES}>
          <Button variant="primary">View My Courses</Button>
        </Link>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card className="p-6">
          <p className="text-sm font-medium text-text-muted">Assigned Courses</p>
          <p className="mt-2 text-3xl font-bold text-text">{dashboard?.totalCourses || 0}</p>
        </Card>
        <Card className="p-6">
          <p className="text-sm font-medium text-text-muted">Pending Assessments</p>
          <p className="mt-2 text-3xl font-bold text-accent">{dashboard?.pendingGrading || 0}</p>
          {dashboard?.pendingGrading ? (
            <Link to={ROUTES.TEACHER_ASSESSMENTS} className="text-xs text-primary hover:underline mt-2 inline-block">Go to Assessments</Link>
          ) : null}
        </Card>
        <Card className="p-6">
          <p className="text-sm font-medium text-text-muted">Upcoming Live Sessions</p>
          <p className="mt-2 text-3xl font-bold text-text">{dashboard?.upcomingSessions || 0}</p>
        </Card>
        <Card className="p-6">
          <p className="text-sm font-medium text-text-muted">Assignments & Quizzes</p>
          <p className="mt-2 text-sm text-text-muted">Upload course work and review submissions.</p>
          <Link to={ROUTES.TEACHER_WORK} className="text-xs text-primary hover:underline mt-2 inline-block">
            Open Work
          </Link>
        </Card>
      </div>

      <Card className="overflow-hidden">
        <div className="border-b border-border p-5">
          <h2 className="text-lg font-semibold text-text">My Courses</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-surface-muted">
              <tr>
                <th className="px-5 py-3 font-medium text-text-muted">Course</th>
                <th className="px-5 py-3 font-medium text-text-muted text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {courses.length === 0 ? (
                <tr>
                  <td colSpan={2} className="px-5 py-8 text-center text-text-muted">
                    You have not been assigned any courses yet.
                  </td>
                </tr>
              ) : (
                courses.map((course) => (
                  <tr key={course._id} className="hover:bg-surface-muted">
                    <td className="px-5 py-3 font-medium text-text">{course.title}</td>
                    <td className="px-5 py-3 text-right">
                      <Link to={ROUTES.TEACHER_COURSE(course._id)}>
                        <Button variant="outline" size="sm">Manage</Button>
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