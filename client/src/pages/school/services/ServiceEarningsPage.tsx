import { useQuery } from '@tanstack/react-query';
import { Alert, Badge, Card, Spinner } from '@/components/ui';
import { listServiceEarnings } from '@/api/school/services';
import { errorMessage } from '@/utils/errorMessage';
import { QUERY_KEYS } from '@/utils/constants';

const formatKes = (amount: number) => new Intl.NumberFormat('en-KE', {
  style: 'currency',
  currency: 'KES',
  maximumFractionDigits: 0,
}).format(amount);

const payoutLabel = (status: string) => status === 'not_earned'
  ? 'No career payout'
  : status.replaceAll('_', ' ');

export default function ServiceEarningsPage() {
  const earningsQuery = useQuery({
    queryKey: [...QUERY_KEYS.SERVICE_REQUESTS, 'earnings'],
    queryFn: listServiceEarnings,
  });

  if (earningsQuery.isPending) {
    return <div className="flex justify-center py-16"><Spinner size="lg" /></div>;
  }
  if (earningsQuery.isError) {
    return <Alert variant="danger" title="Could not load service earnings">
      {errorMessage(earningsQuery.error)}
    </Alert>;
  }

  const { totals, items } = earningsQuery.data;
  const cards = [
    { label: 'Paid services', value: formatKes(totals.paidServicesKes), detail: `${totals.paidServiceCount} paid requests` },
    { label: 'System earnings', value: formatKes(totals.systemEarningsKes), detail: 'Paid service income retained by the system' },
    { label: 'Career user earnings', value: formatKes(totals.careerEarningsKes), detail: 'Completed Career work' },
    { label: 'Payouts paid', value: formatKes(totals.payoutPaidKes), detail: 'Released to Career users' },
    { label: 'Payouts pending', value: formatKes(totals.payoutPendingKes), detail: 'Awaiting payout release' },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-text">Service earnings</h1>
        <p className="mt-1 text-sm text-text-muted">
          Review paid services, system earnings, and Career user payout status.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {cards.map((card) => (
          <Card key={card.label} className="p-5">
            <p className="text-sm text-text-muted">{card.label}</p>
            <p className="mt-2 text-2xl font-bold text-text">{card.value}</p>
            <p className="mt-1 text-xs text-text-muted">{card.detail}</p>
          </Card>
        ))}
      </div>

      <Card className="p-5">
        <h2 className="text-lg font-semibold text-text">Paid service requests</h2>
        {items.length === 0 ? (
          <p className="mt-4 text-sm text-text-muted">No paid service requests yet.</p>
        ) : (
          <div className="mt-4 space-y-3">
            {items.map((item) => (
              <div key={item.serviceRequestId} className="rounded border border-border p-4">
                <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
                  <div>
                    <p className="text-xs text-text-muted">{item.reference}</p>
                    <p className="mt-1 font-medium text-text">{item.serviceName}</p>
                    <p className="mt-1 text-sm text-text-muted">
                      Paid {item.paidAt ? new Date(item.paidAt).toLocaleString() : '—'}
                    </p>
                  </div>
                  <Badge variant={item.payoutStatus === 'paid' ? 'success' : item.payoutStatus === 'pending' ? 'warning' : 'default'}>
                    {payoutLabel(item.payoutStatus)}
                  </Badge>
                </div>
                <div className="mt-3 grid gap-2 border-t border-border pt-3 text-sm sm:grid-cols-3">
                  <p className="text-text-muted">
                    Paid amount <span className="font-medium text-text">{item.amountKes === null ? 'Unavailable' : formatKes(item.amountKes)}</span>
                  </p>
                  <p className="text-text-muted">
                    System earnings <span className="font-medium text-text">{item.systemEarningsKes === null ? 'Unavailable' : formatKes(item.systemEarningsKes)}</span>
                  </p>
                  <p className="text-text-muted">
                    Career earnings <span className="font-medium text-text">{formatKes(item.careerEarningsKes)}</span>
                  </p>
                </div>
                {item.payoutReference && (
                  <p className="mt-2 text-xs text-text-muted">Payout reference: {item.payoutReference}</p>
                )}
              </div>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
}
