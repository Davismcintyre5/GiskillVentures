import { Link, useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { request } from '@/api/axios';
import { ROUTES } from '@/utils/constants';
import { errorMessage } from '@/utils/errorMessage';
import type { ApiResponse } from '@/types/common';
import { Alert, Badge, Button, Card, Spinner } from '@/components/ui';

type CourseEnrollment = {
  _id: string;
  status: 'active' | 'completed' | 'withdrawn';
  enrolledAt: string;
  course: {
    _id: string;
    title: string;
    description: string;
    shortDescription: string;
    thumbnailUrl: string;
    durationWeeks: number;
    category: string;
    level: string;
    curriculum: string;
    requirements: string[];
    outcomes: string[];
  };
};

export default function TraineeCourseDetailPage() {
  const { id } = useParams<{ id: string }>();

  const { data, isLoading, isError, error } = useQuery({
    queryKey: ['trainee-course', id],
    queryFn: async () => {
      const response = await request<ApiResponse<CourseEnrollment>>({
        url: `/trainee/courses/${id}`,
        method: 'GET',
      });
      return response.data;
    },
    enabled: !!id,
  });

  if (isLoading) {
    return (
      <div className="flex justify-center py-12">
        <Spinner size="lg" />
      </div>
    );
  }

  if (isError || !data) {
    return (
      <Alert variant="danger" title="Course not found">
        {errorMessage(error)}
      </Alert>
    );
  }

  const { course } = data;

  return (
    <div className="space-y-6">
      <Link to={ROUTES.TRAINEE_COURSES}>
        <Button variant="ghost" size="sm">← Back to My Courses</Button>
      </Link>

      <Card className="overflow-hidden">
        {course.thumbnailUrl && (
          <img src={course.thumbnailUrl} alt="" className="h-64 w-full object-cover" />
        )}
        <div className="p-6">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h1 className="text-2xl font-bold text-text">{course.title}</h1>
              <p className="mt-1 text-sm text-text-muted">
                {[course.category, course.level, `${course.durationWeeks} weeks`]
                  .filter(Boolean)
                  .join(' · ')}
              </p>
            </div>
            <Badge variant={data.status === 'active' ? 'success' : 'default'}>
              {data.status}
            </Badge>
          </div>

          {course.shortDescription && (
            <p className="mt-5 text-base text-text">{course.shortDescription}</p>
          )}
          {course.description && (
            <p className="mt-4 whitespace-pre-line text-sm text-text-muted">
              {course.description}
            </p>
          )}

          {course.requirements?.length > 0 && (
            <div className="mt-6">
              <h2 className="font-semibold text-text">Requirements</h2>
              <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-text-muted">
                {course.requirements.map((requirement) => (
                  <li key={requirement}>{requirement}</li>
                ))}
              </ul>
            </div>
          )}

          {course.outcomes?.length > 0 && (
            <div className="mt-6">
              <h2 className="font-semibold text-text">What you will learn</h2>
              <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-text-muted">
                {course.outcomes.map((outcome) => (
                  <li key={outcome}>{outcome}</li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </Card>
    </div>
  );
}
