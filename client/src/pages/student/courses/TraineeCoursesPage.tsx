import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { request } from '@/api/axios';
import { ROUTES } from '@/utils/constants';
import { errorMessage } from '@/utils/errorMessage';
import type { ApiResponse } from '@/types/common';
import { Alert, Badge, Button, Card, EmptyState, Spinner } from '@/components/ui';

type CourseEnrollment = {
  _id: string;
  status: 'active' | 'completed' | 'withdrawn';
  enrolledAt: string;
  course: {
    _id: string;
    title: string;
    slug: string;
    thumbnailUrl: string;
    durationWeeks: number;
    category: string;
    level: string;
  } | null;
};

const listMyCourses = async () => {
  const response = await request<ApiResponse<CourseEnrollment[]>>({
    url: '/trainee/courses',
    method: 'GET',
  });
  return response.data;
};

export default function TraineeCoursesPage() {
  const { data, isLoading, isError, error } = useQuery({
    queryKey: ['trainee-courses'],
    queryFn: listMyCourses,
  });

  if (isLoading) {
    return (
      <div className="flex justify-center py-12">
        <Spinner size="lg" />
      </div>
    );
  }

  if (isError) {
    return (
      <Alert variant="danger" title="Could not load courses">
        {errorMessage(error)}
      </Alert>
    );
  }

  const enrollments = data ?? [];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-text">My Courses</h1>
        <p className="mt-1 text-sm text-text-muted">View and continue your enrolled courses.</p>
      </div>

      {enrollments.length === 0 ? (
        <Card>
          <EmptyState
            title="No courses yet"
            description="You are not enrolled in any courses."
          />
        </Card>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {enrollments.map((enrollment) => {
            const course = enrollment.course;
            if (!course) return null;

            return (
              <Card key={enrollment._id} className="overflow-hidden">
                {course.thumbnailUrl && (
                  <img
                    src={course.thumbnailUrl}
                    alt=""
                    className="h-40 w-full object-cover"
                  />
                )}
                <div className="space-y-4 p-5">
                  <div>
                    <div className="flex items-start justify-between gap-3">
                      <h2 className="font-semibold text-text">{course.title}</h2>
                      <Badge
                        variant={
                          enrollment.status === 'active'
                            ? 'success'
                            : enrollment.status === 'completed'
                              ? 'info'
                              : 'default'
                        }
                      >
                        {enrollment.status}
                      </Badge>
                    </div>
                    <p className="mt-1 text-xs text-text-muted">
                      {[course.category, course.level, `${course.durationWeeks} weeks`]
                        .filter(Boolean)
                        .join(' · ')}
                    </p>
                  </div>
                  <Link to={ROUTES.TRAINEE_COURSE(course._id)}>
                    <Button variant="outline" size="sm" className="w-full">
                      Open Course
                    </Button>
                  </Link>
                </div>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
