import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { fetchCourses } from '@/api/public/courses';
import { useSchool } from '@/hooks/useSchool';
import { Card, Badge, Button, Spinner } from '@/components/ui';
import { formatDualMoney } from '@/utils/formatMoney';
import { QUERY_KEYS, ROUTES } from '@/utils/constants';
import type { PublicCourse } from '@/types/public';

const CourseCard = ({ course, showUsd, rate }: { course: PublicCourse; showUsd: boolean; rate: number }) => (
  <Card className="flex flex-col">
    {course.thumbnailUrl && (
      <img
        src={course.thumbnailUrl}
        alt={course.title}
        className="mb-4 h-40 w-full rounded object-cover"
      />
    )}
    <div className="mb-2 flex items-center gap-2">
      {course.category && <Badge variant="info">{course.category}</Badge>}
      {course.level && <Badge variant="default">{course.level}</Badge>}
    </div>
    <h3 className="mb-2 text-base font-semibold text-text">{course.title}</h3>
    <p className="mb-4 flex-1 text-sm text-text-muted">{course.shortDescription}</p>
    <p className="mb-4 text-lg font-bold text-accent">
      {formatDualMoney(course.feeCents, course.feeUsdCents, { showUsd, exchangeRateUsdToKes: rate, currency: course.currency })}
    </p>
    <Link to={ROUTES.COURSE_DETAIL(course.slug)}>
      <Button variant="outline" size="sm" className="w-full">View details</Button>
    </Link>
  </Card>
);

export const CoursesPreview = () => {
  const { school } = useSchool();
  const { data: courses, isLoading } = useQuery({
    queryKey: QUERY_KEYS.COURSES,
    queryFn: fetchCourses,
    staleTime: 5 * 60_000,
  });

  const preview = (courses || []).slice(0, 3);

  return (
    <section className="bg-surface-muted py-16 sm:py-24">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mb-10 text-center">
          <h2 className="mb-3 text-3xl font-bold tracking-tight text-text sm:text-4xl">
            Our courses
          </h2>
          <p className="text-base text-text-muted">
            Practical training in high-demand skills.
          </p>
        </div>

        {isLoading && (
          <div className="flex justify-center py-12">
            <Spinner size="lg" />
          </div>
        )}

        {preview.length > 0 && (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {preview.map((c) => (
              <CourseCard
                key={c._id}
                course={c}
                showUsd={school?.showUsd || false}
                rate={school?.exchangeRateUsdToKes || 0}
              />
            ))}
          </div>
        )}

        {!isLoading && preview.length === 0 && (
          <p className="text-center text-sm text-text-muted">No courses available yet.</p>
        )}

        <div className="mt-10 text-center">
          <Link to={ROUTES.COURSES}>
            <Button variant="primary" size="md">See all courses</Button>
          </Link>
        </div>
      </div>
    </section>
  );
};

export default CoursesPreview;