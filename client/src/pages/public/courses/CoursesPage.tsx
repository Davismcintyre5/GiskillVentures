import { useQuery } from '@tanstack/react-query';
import { fetchCourses } from '@/api/public/courses';
import { useSchool } from '@/hooks/useSchool';
import { Alert, Card, Badge, Button, Spinner, EmptyState } from '@/components/ui';
import { Link } from 'react-router-dom';
import { formatDualMoney } from '@/utils/formatMoney';
import { QUERY_KEYS, ROUTES } from '@/utils/constants';
import { fetchPaymentMethods } from '@/api/public/paymentMethods';

export default function CoursesPage() {
  const { school } = useSchool();
  const { data: courses, isLoading } = useQuery({
    queryKey: QUERY_KEYS.COURSES,
    queryFn: fetchCourses,
    staleTime: 5 * 60_000,
  });
  const { data: paymentMethods, isError: isPaymentMethodsError } = useQuery({
    queryKey: QUERY_KEYS.PUBLIC_PAYMENT_METHODS,
    queryFn: fetchPaymentMethods,
  });

  return (
    <section className="bg-surface-muted">
      <div className="relative overflow-hidden bg-primary text-primary-fg">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_right,_rgba(255,255,255,0.18),_transparent_38%),radial-gradient(circle_at_bottom_left,_rgba(255,255,255,0.08),_transparent_32%)]" />
        <div className="relative mx-auto max-w-7xl px-4 py-16 sm:px-6 sm:py-20 lg:px-8">
          <div className="max-w-3xl">
            <Badge variant="info" className="border-primary-fg/20 bg-primary-fg/10 text-primary-fg">
              Learn practical skills
            </Badge>
            <h1 className="mt-5 text-4xl font-bold leading-tight tracking-tight sm:text-5xl lg:text-6xl">
              Courses designed for real-world success
            </h1>
            <p className="mt-5 max-w-2xl text-base leading-7 text-primary-fg/75 sm:text-lg">
              Explore hands-on training in high-demand skills, guided by practical learning and clear career outcomes.
            </p>
            <button
              type="button"
              className="mt-8 inline-flex h-11 items-center justify-center rounded-md bg-accent px-5 text-sm font-semibold text-accent-fg transition hover:opacity-90"
              onClick={() => document.getElementById('course-catalog')?.scrollIntoView({ behavior: 'smooth' })}
            >
              Explore courses
            </button>
          </div>
        </div>
      </div>

      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8">
        <div id="course-catalog" className="mb-8">
          <p className="text-sm font-semibold uppercase tracking-widest text-accent">Course catalog</p>
          <h2 className="mt-2 text-3xl font-bold tracking-tight text-text">Find your next course</h2>
        </div>

        {isLoading && (
          <div className="flex justify-center py-12">
            <Spinner size="lg" />
          </div>
        )}

        {courses && courses.length === 0 && (
          <EmptyState title="No courses yet" description="Check back soon." />
        )}

        {courses && courses.length > 0 && (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {courses.map((c) => (
              <Card key={c._id} className="group flex flex-col overflow-hidden p-0 transition duration-200 hover:-translate-y-1 hover:border-accent/40 hover:shadow-lg">
                {c.thumbnailUrl && (
                  <img
                    src={c.thumbnailUrl}
                    alt={c.title}
                    className="h-48 w-full object-cover transition duration-300 group-hover:scale-[1.02]"
                  />
                )}
                <div className="flex flex-1 flex-col p-6">
                  <div className="mb-3 flex flex-wrap gap-2">
                    {c.category && <Badge variant="info">{c.category}</Badge>}
                    {c.level && <Badge>{c.level}</Badge>}
                  </div>
                  <h3 className="mb-2 text-xl font-bold text-text">{c.title}</h3>
                  <p className="mb-5 flex-1 text-sm leading-6 text-text-muted">{c.shortDescription}</p>
                  <div className="border-t border-border pt-5">
                    <p className="text-xs font-semibold uppercase tracking-wider text-text-muted">Course fee</p>
                    <p className="mt-1 text-2xl font-bold text-accent">
                      {formatDualMoney(c.feeCents, c.feeUsdCents, {
                        showUsd: school?.showUsd || false,
                        exchangeRateUsdToKes: school?.exchangeRateUsdToKes || 0,
                        currency: c.currency,
                      })}
                    </p>
                  </div>
                  <Link to={ROUTES.COURSE_DETAIL(c.slug)} className="mt-5">
                    <Button variant="primary" className="w-full">
                      View course details
                    </Button>
                  </Link>
                </div>
              </Card>
            ))}
          </div>
        )}

        {isPaymentMethodsError && (
          <div className="mt-8">
            <Alert variant="danger" title="Payment Options Unavailable">
              Payment options could not be loaded. Please contact us for current payment details.
            </Alert>
          </div>
        )}

        {paymentMethods && paymentMethods.length > 0 && (
          <div className="mt-14">
            <p className="text-sm font-semibold uppercase tracking-widest text-accent">Enrollment</p>
            <h2 className="mt-2 mb-6 text-3xl font-bold text-text">Payment Options</h2>
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {paymentMethods.map((method) => (
                <Card key={method._id} className="p-6">
                  <div className="flex items-center justify-between gap-3">
                    <h3 className="text-lg font-bold text-text">{method.name}</h3>
                    {method.mode === 'online' && <Badge variant="info">Online</Badge>}
                  </div>
                  {method.code === 'bank' && (
                    <dl className="mt-2 space-y-1 text-sm text-text-muted">
                      <div>Bank name: {method.config.bankName}</div>
                      <div>Account name: {method.config.accountName}</div>
                      <div>Account number: {method.config.accountNumber}</div>
                      <div>Branch: {method.config.branch}</div>
                      <div>SWIFT code: {method.config.swiftCode}</div>
                    </dl>
                  )}
                  {method.code === 'mpesa' && method.config.collectionType === 'buy_goods' && (
                    <p className="mt-2 text-sm text-text-muted">Till number: {method.config.tillNumber}</p>
                  )}
                </Card>
              ))}
            </div>
          </div>
        )}
      </div>
    </section>
  );
}