import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { fetchCourses } from '@/api/public/courses';
import { useSchool } from '@/hooks/useSchool';
import { Card, Badge, Button, Spinner } from '@/components/ui';
import { formatDualMoney } from '@/utils/formatMoney';
import { QUERY_KEYS, ROUTES } from '@/utils/constants';
import type { PublicCourse } from '@/types/public';

const CourseCard = ({ course, showUsd, rate }: { course: PublicCourse; showUsd: boolean; rate: number }) => (
  <Card className="group flex flex-col overflow-hidden p-0 transition duration-200 hover:-translate-y-1 hover:border-accent/40 hover:shadow-lg">
    {course.thumbnailUrl && (
      <img
        src={course.thumbnailUrl}
        alt={course.title}
        className="h-48 w-full object-cover transition duration-300 group-hover:scale-[1.02]"
      />
    )}
    <div className="flex flex-1 flex-col p-6">
      <div className="mb-3 flex flex-wrap items-center gap-2">
        {course.category && <Badge variant="info">{course.category}</Badge>}
        {course.level && <Badge variant="default">{course.level}</Badge>}
      </div>
      <h3 className="mb-2 text-xl font-bold text-text">{course.title}</h3>
      <p className="mb-5 flex-1 text-sm leading-6 text-text-muted">{course.shortDescription}</p>
      <div className="border-t border-border pt-5">
        <p className="text-xs font-semibold uppercase tracking-wider text-text-muted">Course fee</p>
        <p className="mt-1 text-2xl font-bold text-accent">
          {formatDualMoney(course.feeCents, course.feeUsdCents, { showUsd, exchangeRateUsdToKes: rate, currency: course.currency })}
        </p>
      </div>
      <Link to={ROUTES.COURSE_DETAIL(course.slug)} className="mt-5">
        <Button variant="outline" className="w-full">View course details</Button>
      </Link>
    </div>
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
        <div className="mb-10 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-sm font-semibold uppercase tracking-widest text-accent">Popular programs</p>
            <h2 className="mt-2 text-3xl font-bold tracking-tight text-text sm:text-4xl">
              Our courses
            </h2>
          </div>
          <p className="max-w-md text-sm leading-6 text-text-muted sm:text-right">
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