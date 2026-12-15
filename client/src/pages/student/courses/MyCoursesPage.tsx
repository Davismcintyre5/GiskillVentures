import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { request } from '@/api/axios';
import { ROUTES } from '@/utils/constants';
import { Card, Spinner, Badge, Button, EmptyState, Alert } from '@/components/ui';

export default function MyCoursesPage() {
  const { data, isLoading, isError, error } = useQuery({
    queryKey: ['trainee-courses'],
    queryFn: () => request<{ data: any[] }>({ url: '/trainee/courses', method: 'GET' }),
  });

  if (isLoading) return <div className="p-12 flex justify-center"><Spinner size="lg" /></div>;
  if (isError) return <div className="p-12"><Alert variant="danger" title="Error">{error instanceof Error ? error.message : 'Failed to load'}</Alert></div>;

  const courses = data?.data || [];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-text">My Courses</h1>
        <p className="mt-1 text-sm text-text-muted">All courses you are currently enrolled in.</p>
      </div>

      {courses.length === 0 ? (
        <Card>
          <EmptyState title="No courses yet" description="You haven't been enrolled in any courses." />
        </Card>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {courses.map((enrollment: any) => (
            <Card key={enrollment._id} className="p-5 flex flex-col">
              {enrollment.course?.thumbnailUrl && (
                <img 
                  src={enrollment.course.thumbnailUrl} 
                  alt={enrollment.course.title} 
                  className="h-40 w-full rounded object-cover mb-4"
                />
              )}
              <div className="flex items-center gap-2 mb-2">
                <Badge variant={enrollment.status === 'active' ? 'success' : 'default'}>
                  {enrollment.status}
                </Badge>
              </div>
              <h3 className="text-lg font-semibold text-text mb-1">{enrollment.course?.title}</h3>
              <p className="text-sm text-text-muted mb-4">{enrollment.course?.category} · {enrollment.course?.durationWeeks} weeks</p>
              
              <Link to={ROUTES.TRAINEE_COURSE(enrollment.course?._id)} className="mt-auto">
                <Button variant="primary" className="w-full">Open Course</Button>
              </Link>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}