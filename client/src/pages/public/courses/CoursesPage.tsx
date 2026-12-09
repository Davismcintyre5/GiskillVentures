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
    <section className="bg-surface py-12 sm:py-16">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <h1 className="mb-3 text-3xl font-bold tracking-tight text-text sm:text-4xl">
          Courses
        </h1>
        <p className="mb-10 text-base text-text-muted">
          Practical, hands-on training in high-demand skills.
        </p>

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
              <Card key={c._id} className="flex flex-col">
                {c.thumbnailUrl && (
                  <img
                    src={c.thumbnailUrl}
                    alt={c.title}
                    className="mb-4 h-40 w-full rounded object-cover"
                  />
                )}
                <div className="mb-2 flex flex-wrap gap-2">
                  {c.category && <Badge variant="info">{c.category}</Badge>}
                  {c.level && <Badge>{c.level}</Badge>}
                </div>
                <h3 className="mb-2 text-base font-semibold text-text">{c.title}</h3>
                <p className="mb-4 flex-1 text-sm text-text-muted">{c.shortDescription}</p>
                <p className="mb-4 text-lg font-bold text-accent">
                  {formatDualMoney(c.feeCents, c.feeUsdCents, {
                    showUsd: school?.showUsd || false,
                    exchangeRateUsdToKes: school?.exchangeRateUsdToKes || 0,
                    currency: c.currency,
                  })}
                </p>
                <Link to={ROUTES.COURSE_DETAIL(c.slug)}>
                  <Button variant="primary" size="sm" className="w-full">
                    View details
                  </Button>
                </Link>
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
          <div className="mt-12">
            <h2 className="mb-4 text-xl font-bold text-text">Payment Options</h2>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {paymentMethods.map((method) => (
                <Card key={method._id}>
                  <div className="flex items-center gap-2">
                    <h3 className="font-semibold text-text">{method.name}</h3>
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
                  {method.code === 'mpesa' && method.config.collectionType === 'paybill' && (
                    <dl className="mt-2 space-y-1 text-sm text-text-muted">
                      <div>Business number: {method.config.businessNumber}</div>
                      <div>Account number: {method.config.accountNumber}</div>
                    </dl>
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