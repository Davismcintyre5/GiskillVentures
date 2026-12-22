import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Alert, Badge, Button, Card, Input, Spinner, type BadgeVariant } from '@/components/ui';
import { listSponsorships } from '@/api/school/sponsorships';
import { formatMoney } from '@/utils/formatMoney';
import { QUERY_KEYS } from '@/utils/constants';

const statusVariant = (status: string): BadgeVariant => {
  if (status === 'paid') return 'success';
  if (status === 'failed') return 'danger';
  if (status === 'pending_manual') return 'warning';
  return 'default';
};

export default function SponsorshipsPage() {
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const { data, isLoading, isError, error } = useQuery({
    queryKey: [...QUERY_KEYS.SPONSORSHIPS, page, search, status],
    queryFn: () => listSponsorships({ page, limit: 20, search, status }),
    refetchInterval: 15000,
  });
  const meta = data?.meta;

  if (isLoading) return <div className="flex justify-center p-12"><Spinner size="lg" /></div>;
  if (isError) {
    return (
      <Alert variant="danger" title="Sponsorships could not be loaded">
        {error instanceof Error ? error.message : 'Please try again.'}
      </Alert>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-text">Sponsorships</h1>
        <p className="mt-1 text-sm text-text-muted">View public sponsorship submissions and payments.</p>
      </div>

      <Card className="p-4">
        <div className="grid gap-3 sm:grid-cols-[1fr_180px]">
          <Input
            value={search}
            onChange={(event) => {
              setSearch(event.target.value);
              setPage(1);
            }}
            placeholder="Search reference, package, name, or email"
          />
          <select
            value={status}
            onChange={(event) => {
              setStatus(event.target.value);
              setPage(1);
            }}
            className="h-10 rounded border border-border bg-surface px-3 text-sm text-text"
          >
            <option value="">All statuses</option>
            <option value="pending">Pending</option>
            <option value="pending_manual">Pending bank transfer</option>
            <option value="paid">Paid</option>
            <option value="failed">Failed</option>
          </select>
        </div>
      </Card>

      <Card className="overflow-hidden p-0">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-border bg-surface-muted">
              <tr>
                <th className="px-4 py-3 font-semibold text-text">Reference</th>
                <th className="px-4 py-3 font-semibold text-text">Sponsor</th>
                <th className="px-4 py-3 font-semibold text-text">Package</th>
                <th className="px-4 py-3 font-semibold text-text">Amount</th>
                <th className="px-4 py-3 font-semibold text-text">Payment</th>
                <th className="px-4 py-3 font-semibold text-text">Status</th>
                <th className="px-4 py-3 font-semibold text-text">Notes</th>
              </tr>
            </thead>
            <tbody>
              {data?.items.map((item) => (
                <tr key={item._id} className="border-b border-border last:border-0">
                  <td className="px-4 py-3 font-mono text-xs text-text">{item.reference}</td>
                  <td className="px-4 py-3">
                    <p className="font-medium text-text">{item.donor.name}</p>
                    <p className="text-xs text-text-muted">{item.donor.email}</p>
                    <p className="text-xs text-text-muted">{item.donor.country}</p>
                  </td>
                  <td className="px-4 py-3 text-text">{item.packageTitle}</td>
                  <td className="px-4 py-3 font-semibold text-text">
                    {formatMoney(item.amountCents, item.currency)}
                  </td>
                  <td className="px-4 py-3 text-text">{item.paymentProvider}</td>
                  <td className="px-4 py-3">
                    <Badge variant={statusVariant(item.status)}>{item.status.replace('_', ' ')}</Badge>
                  </td>
                  <td className="max-w-xs px-4 py-3 text-xs text-text-muted">
                    {item.notes || '-'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {!data?.items.length && (
          <div className="p-10 text-center text-sm text-text-muted">No sponsorships found.</div>
        )}
      </Card>

      {meta && meta.totalPages > 1 && (
        <div className="flex items-center justify-between">
          <p className="text-sm text-text-muted">Page {page} of {meta.totalPages}</p>
          <div className="flex gap-2">
            <Button variant="outline" size="sm" disabled={page === 1} onClick={() => setPage((value) => value - 1)}>Previous</Button>
            <Button variant="outline" size="sm" disabled={page >= meta.totalPages} onClick={() => setPage((value) => value + 1)}>Next</Button>
          </div>
        </div>
      )}
    </div>
  );
}
