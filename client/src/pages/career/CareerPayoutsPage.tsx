import { useEffect, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { getMyCareerPayouts, saveCareerSettlementDetails } from '@/api/career';
import {
  Alert,
  Badge,
  Button,
  Card,
  FormField,
  Input,
  Select,
  Spinner,
} from '@/components/ui';
import { useToast } from '@/hooks/useToast';
import { errorMessage } from '@/utils/errorMessage';
import { QUERY_KEYS } from '@/utils/constants';
import type { CareerSettlementDetails } from '@/types/career';

type SettlementForm = {
  method: 'mpesa' | 'bank';
  accountName: string;
  phone: string;
  bankName: string;
  accountNumber: string;
  branch: string;
  swiftCode: string;
};

const EMPTY_FORM: SettlementForm = {
  method: 'mpesa',
  accountName: '',
  phone: '',
  bankName: '',
  accountNumber: '',
  branch: '',
  swiftCode: '',
};

const formatKes = (amount: number) => new Intl.NumberFormat('en-KE', {
  style: 'currency',
  currency: 'KES',
  maximumFractionDigits: 0,
}).format(amount);

export default function CareerPayoutsPage() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [form, setForm] = useState<SettlementForm>(EMPTY_FORM);
  const [error, setError] = useState<string | null>(null);
  const payoutsQuery = useQuery({
    queryKey: QUERY_KEYS.CAREER_PAYOUTS_SUMMARY,
    queryFn: getMyCareerPayouts,
  });

  useEffect(() => {
    const details = payoutsQuery.data?.settlementDetails;
    if (!details) return;
    setForm({
      ...EMPTY_FORM,
      method: details.method,
      accountName: details.accountName,
      ...(details.method === 'mpesa'
        ? { phone: details.phone }
        : {
          bankName: details.bankName,
          accountNumber: details.accountNumber,
          branch: details.branch,
          swiftCode: details.swiftCode,
        }),
    });
  }, [payoutsQuery.data?.settlementDetails]);

  const settlementMutation = useMutation({
    mutationFn: (details: CareerSettlementDetails) => saveCareerSettlementDetails(details),
    onSuccess: async () => {
      setError(null);
      await queryClient.invalidateQueries({ queryKey: QUERY_KEYS.CAREER_PAYOUTS_SUMMARY });
      toast({ title: 'Settlement details saved securely', variant: 'success' });
    },
    onError: (saveError: unknown) => setError(errorMessage(saveError)),
  });

  if (payoutsQuery.isPending) return <div className="flex justify-center py-16"><Spinner size="lg" /></div>;
  if (payoutsQuery.isError) {
    return <Alert variant="danger" title="Could not load your payouts">{errorMessage(payoutsQuery.error)}</Alert>;
  }

  const payouts = payoutsQuery.data;
  const submit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);
    if (form.method === 'mpesa') {
      settlementMutation.mutate({
        method: 'mpesa',
        accountName: form.accountName,
        phone: form.phone,
      });
    } else {
      settlementMutation.mutate({
        method: 'bank',
        accountName: form.accountName,
        bankName: form.bankName,
        accountNumber: form.accountNumber,
        branch: form.branch,
        swiftCode: form.swiftCode,
      });
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-text">Payouts</h1>
        <p className="mt-1 text-sm text-text-muted">Manage settlement details and track earnings from completed work.</p>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <Card className="p-5">
          <p className="text-sm text-text-muted">Earned</p>
          <p className="mt-2 text-2xl font-bold text-text">{formatKes(payouts.totals.earnedKes)}</p>
        </Card>
        <Card className="p-5">
          <p className="text-sm text-text-muted">Paid</p>
          <p className="mt-2 text-2xl font-bold text-text">{formatKes(payouts.totals.paidKes)}</p>
        </Card>
        <Card className="p-5">
          <p className="text-sm text-text-muted">Pending</p>
          <p className="mt-2 text-2xl font-bold text-accent">{formatKes(payouts.totals.pendingKes)}</p>
        </Card>
      </div>

      {error && <Alert variant="danger" title="Could not save settlement details">{error}</Alert>}
      <Card className="p-6">
        <div className="mb-5">
          <h2 className="text-lg font-semibold text-text">Settlement details</h2>
          <p className="mt-1 text-sm text-text-muted">
            Details are encrypted when stored and visible only to you and authorized administrators.
          </p>
          {payouts.settlementDetails && (
            <Badge variant="success" className="mt-3">Details saved</Badge>
          )}
        </div>
        <form className="space-y-4" onSubmit={submit}>
          <FormField label="Payment method" required>
            <Select
              value={form.method}
              options={[
                { value: 'mpesa', label: 'M-Pesa' },
                { value: 'bank', label: 'Bank transfer' },
              ]}
              onChange={(event) => setForm({ ...form, method: event.target.value as 'mpesa' | 'bank' })}
            />
          </FormField>
          <FormField label="Account holder name" required>
            <Input
              required
              minLength={2}
              maxLength={120}
              autoComplete="name"
              value={form.accountName}
              onChange={(event) => setForm({ ...form, accountName: event.target.value })}
            />
          </FormField>
          {form.method === 'mpesa' ? (
            <FormField label="M-Pesa phone number" required>
              <Input
                required
                type="tel"
                autoComplete="tel"
                value={form.phone}
                onChange={(event) => setForm({ ...form, phone: event.target.value })}
                placeholder="+254..."
              />
            </FormField>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2">
              <FormField label="Bank name" required>
                <Input
                  required
                  maxLength={120}
                  value={form.bankName}
                  onChange={(event) => setForm({ ...form, bankName: event.target.value })}
                />
              </FormField>
              <FormField label="Account number" required>
                <Input
                  required
                  minLength={3}
                  maxLength={34}
                  autoComplete="off"
                  value={form.accountNumber}
                  onChange={(event) => setForm({ ...form, accountNumber: event.target.value })}
                />
              </FormField>
              <FormField label="Branch (optional)">
                <Input
                  maxLength={100}
                  value={form.branch}
                  onChange={(event) => setForm({ ...form, branch: event.target.value })}
                />
              </FormField>
              <FormField label="SWIFT/BIC (optional)">
                <Input
                  maxLength={11}
                  value={form.swiftCode}
                  onChange={(event) => setForm({ ...form, swiftCode: event.target.value.toUpperCase() })}
                />
              </FormField>
            </div>
          )}
          <Button type="submit" loading={settlementMutation.isPending}>
            Save settlement details
          </Button>
        </form>
      </Card>

      <Card className="p-6">
        <h2 className="text-lg font-semibold text-text">Payout history</h2>
        {payouts.items.length === 0 ? (
          <p className="mt-4 border-t border-border pt-4 text-sm text-text-muted">
            Completed and approved work will appear here when it is eligible for payout.
          </p>
        ) : (
          <div className="mt-4 divide-y divide-border">
            {payouts.items.map((item) => (
              <div key={item.serviceRequestId} className="flex flex-wrap items-center justify-between gap-3 py-4">
                <div>
                  <p className="font-medium text-text">{item.serviceName}</p>
                  <p className="mt-1 text-sm text-text-muted">
                    Completed {new Date(item.completedAt).toLocaleDateString()}
                    {item.paymentReference ? ` · Ref ${item.paymentReference}` : ''}
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <span className="font-semibold text-text">{formatKes(item.amountKes)}</span>
                  <Badge variant={item.status === 'paid' ? 'success' : 'warning'}>
                    {item.status}
                  </Badge>
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
}
