import { useParams, Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { fetchCourseBySlug } from '@/api/public/courses';
import { useSchool } from '@/hooks/useSchool';
import { Badge, Button, Spinner, Alert } from '@/components/ui';
import { formatDualMoney } from '@/utils/formatMoney';
import { QUERY_KEYS, ROUTES } from '@/utils/constants';

export default function CourseDetailPage() {
  const { slug } = useParams<{ slug: string }>();
  const { school } = useSchool();

  const { data: course, isLoading, isError } = useQuery({
    queryKey: [...QUERY_KEYS.COURSES, slug],
    queryFn: () => fetchCourseBySlug(slug as string),
    enabled: !!slug,
    staleTime: 5 * 60_000,
  });

  if (isLoading) {
    return (
      <div className="flex justify-center py-20">
        <Spinner size="lg" />
      </div>
    );
  }

  if (isError || !course) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16">
        <Alert variant="danger" title="Course not found">
          <Link to={ROUTES.COURSES} className="underline">Back to courses</Link>
        </Alert>
      </div>
    );
  }

  return (
    <section className="bg-surface py-12 sm:py-16">
      <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
        <Link to={ROUTES.COURSES} className="mb-6 inline-block text-sm text-text-muted hover:text-text">
          ← Back to courses
        </Link>

        <div className="mb-4 flex flex-wrap gap-2">
          {course.category && <Badge variant="info">{course.category}</Badge>}
          {course.level && <Badge>{course.level}</Badge>}
          {course.curriculum && course.curriculum !== 'none' && (
            <Badge variant="accent">{course.curriculum}</Badge>
          )}
        </div>

        <h1 className="mb-4 text-3xl font-bold tracking-tight text-text sm:text-4xl">
          {course.title}
        </h1>

        <p className="mb-6 text-lg font-bold text-accent">
          {formatDualMoney(course.feeCents, course.feeUsdCents, {
            showUsd: school?.showUsd || false,
            exchangeRateUsdToKes: school?.exchangeRateUsdToKes || 0,
            currency: course.currency,
          })}
        </p>

        {course.installmentPlan && (
          <div className="mb-6 rounded-lg border border-border bg-surface-muted p-4">
            <h2 className="mb-1 text-sm font-semibold text-text">Installment Plan</h2>
            <p className="whitespace-pre-line text-sm text-text-muted">{course.installmentPlan}</p>
          </div>
        )}

        {course.shortDescription && (
          <p className="mb-6 text-base text-text">{course.shortDescription}</p>
        )}

        {course.description && (
          <div className="prose prose-sm mb-8 max-w-none text-text-muted">
            {course.description}
          </div>
        )}

        {course.requirements && course.requirements.length > 0 && (
          <div className="mb-6">
            <h2 className="mb-2 text-lg font-semibold text-text">Requirements</h2>
            <ul className="list-disc space-y-1 pl-5 text-sm text-text-muted">
              {course.requirements.map((r, i) => <li key={i}>{r}</li>)}
            </ul>
          </div>
        )}

        {course.outcomes && course.outcomes.length > 0 && (
          <div className="mb-8">
            <h2 className="mb-2 text-lg font-semibold text-text">What you'll learn</h2>
            <ul className="list-disc space-y-1 pl-5 text-sm text-text-muted">
              {course.outcomes.map((o, i) => <li key={i}>{o}</li>)}
            </ul>
          </div>
        )}

        <Link to={ROUTES.APPLY}>
          <Button variant="accent" size="lg">Apply for this course</Button>
        </Link>
      </div>
    </section>
  );
}