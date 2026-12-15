import { useParams, Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { request } from '@/api/axios';
import { ROUTES } from '@/utils/constants';
import { Card, Spinner, Alert, Badge, Button, EmptyState } from '@/components/ui';

export default function TeacherCourseDetailPage() {
  const { id } = useParams<{ id: string }>();

  const { data: course, isLoading, isError, error } = useQuery({
    queryKey: ['teacher-course', id],
    queryFn: () => request<{ data: any }>({ url: `/teacher/courses/${id}`, method: 'GET' }),
    enabled: !!id,
  });

  if (isLoading) return <div className="p-12 flex justify-center"><Spinner size="lg" /></div>;
  if (isError) return <div className="p-12"><Alert variant="danger" title="Error">{error instanceof Error ? error.message : 'Failed to load'}</Alert></div>;

  const courseData = course?.data;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <Link to={ROUTES.TEACHER_COURSES} className="text-sm text-text-muted hover:text-text mb-2 inline-block">
            ← Back to My Courses
          </Link>
          <h1 className="text-2xl font-bold text-text">{courseData?.title}</h1>
          <div className="mt-2 flex items-center gap-2">
            <Badge variant={courseData?.isPublished ? 'success' : 'default'}>
              {courseData?.isPublished ? 'Published' : 'Draft'}
            </Badge>
            <Badge variant="info">{courseData?.category}</Badge>
          </div>
        </div>
        <Link to={ROUTES.TEACHER_COURSE_MODULES(id as string)}>
          <Button variant="primary">Manage Content</Button>
        </Link>
      </div>

      <Card className="p-6">
        <h2 className="text-lg font-semibold text-text mb-2">Course Description</h2>
        <p className="text-sm text-text-muted">{courseData?.description || 'No description.'}</p>
      </Card>

      <Card className="p-6">
        <h2 className="text-lg font-semibold text-text mb-4">Modules & Lessons</h2>
        <EmptyState
          title="Content management"
          description="Click 'Manage Content' to add modules and lessons."
        />
      </Card>
    </div>
  );
}