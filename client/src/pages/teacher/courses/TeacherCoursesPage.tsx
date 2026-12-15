import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { request } from '@/api/axios';
import { ROUTES } from '@/utils/constants';
import { Card, Spinner, Badge, Button, EmptyState, Alert } from '@/components/ui';

export default function TeacherCoursesPage() {
  const { data, isLoading, isError, error } = useQuery({
    queryKey: ['teacher-courses'],
    queryFn: () => request<{ data: any[] }>({ url: '/teacher/courses', method: 'GET' }),
  });

  if (isLoading) return <div className="p-12 flex justify-center"><Spinner size="lg" /></div>;
  if (isError) return <div className="p-12"><Alert variant="danger" title="Error">{error instanceof Error ? error.message : 'Failed to load'}</Alert></div>;

  const courses = data?.data || [];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-text">My Courses</h1>
        <p className="mt-1 text-sm text-text-muted">Courses you are assigned to teach.</p>
      </div>

      {courses.length === 0 ? (
        <Card>
          <EmptyState title="No courses" description="You have not been assigned any courses yet." />
        </Card>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {courses.map((course: any) => (
            <Card key={course._id} className="p-5 flex flex-col">
              {course.thumbnailUrl && (
                <img src={course.thumbnailUrl} alt={course.title} className="h-40 w-full rounded object-cover mb-4" />
              )}
              <div className="flex items-center gap-2 mb-2">
                <Badge variant={course.isPublished ? 'success' : 'default'}>
                  {course.isPublished ? 'Published' : 'Draft'}
                </Badge>
              </div>
              <h3 className="text-lg font-semibold text-text mb-1">{course.title}</h3>
              <p className="text-sm text-text-muted mb-4">{course.category} · {course.durationWeeks} weeks</p>
              <Link to={ROUTES.TEACHER_COURSE(course._id)} className="mt-auto">
                <Button variant="primary" className="w-full">Manage Course</Button>
              </Link>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}