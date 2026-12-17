import { useEffect } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { verifyCareerApplicationPayment } from '@/api/career';
import { Alert, Badge, Button, Card, Spinner } from '@/components/ui';
import { QUERY_KEYS, ROUTES } from '@/utils/constants';
import { errorMessage } from '@/utils/errorMessage';

export default function CareerPaymentReturnPage() {
  const [searchParams] = useSearchParams();
  const queryClient = useQueryClient();
  const reference = searchParams.get('reference') || searchParams.get('trxref') || '';
  const paymentQuery = useQuery({
    queryKey: ['career-payment-verification', reference],
    queryFn: () => verifyCareerApplicationPayment(reference),
    enabled: Boolean(reference),
    retry: false,
  });

  useEffect(() => {
    if (paymentQuery.data) {
      void queryClient.invalidateQueries({ queryKey: QUERY_KEYS.CAREER_APPLICATIONS_LIST });
    }
  }, [paymentQuery.data, queryClient]);

  return (
    <div className="mx-auto max-w-2xl">
      <Card className="p-6 sm:p-8">
        <h1 className="text-2xl font-bold text-text">Payment status</h1>
        {!reference ? (
          <Alert variant="warning" title="Payment reference not found" className="mt-5">
            Return to your applications to check the latest payment status.
          </Alert>
        ) : paymentQuery.isPending ? (
          <div className="flex items-center gap-3 py-8 text-text-muted">
            <Spinner /> Verifying your payment…
          </div>
        ) : paymentQuery.isError ? (
          <Alert variant="danger" title="Could not verify payment" className="mt-5">
            {errorMessage(paymentQuery.error)}
          </Alert>
        ) : (
          <div className="mt-5 space-y-4">
            <Badge variant={paymentQuery.data.payment.status === 'paid' ? 'success' : paymentQuery.data.payment.status === 'failed' ? 'danger' : 'warning'}>
              Payment {paymentQuery.data.payment.status}
            </Badge>
            <p className="text-sm text-text-muted">
              Application reference: <span className="font-medium text-text">{paymentQuery.data.reference}</span>
            </p>
            {paymentQuery.data.payment.status === 'pending' && (
              <Alert variant="warning" title="Payment is still processing">
                You can check again shortly or wait for the payment provider confirmation.
              </Alert>
            )}
          </div>
        )}
        <div className="mt-6 flex flex-wrap gap-3">
          {paymentQuery.data?.payment.status === 'pending' && (
            <Button type="button" variant="outline" onClick={() => void paymentQuery.refetch()}>
              Check again
            </Button>
          )}
          <Link to={ROUTES.CAREER_APPLICATIONS}>
            <Button variant="primary">My Applications</Button>
          </Link>
        </div>
      </Card>
    </div>
  );
}
