import { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { listMyPayments, initiatePayment, getPaymentStatus, downloadMyReceipt } from '@/api/student/payments';
import { useSchool } from '@/hooks/useSchool';
import { useAuth } from '@/hooks/useAuth';
import { useToast } from '@/hooks/useToast';
import { errorMessage } from '@/utils/errorMessage';
import { formatMoney, toCents } from '@/utils/formatMoney';
import { downloadBlob } from '@/utils/download';
import { Card, Button, Input, FormField, Badge, Modal, Spinner, EmptyState, Alert } from '@/components/ui';

const normalizePhoneInput = (raw: string) => {
  const digits = String(raw || '').replace(/\D/g, '');
  if (digits.length === 12 && digits.startsWith('254')) return digits;
  if (digits.length === 10 && digits.startsWith('0')) return `254${digits.slice(1)}`;
  if (digits.length === 9) return `254${digits}`;
  return digits;
};

const paySchema = z.object({
  phone: z.string().min(9, 'Phone required'),
  amount: z.string().min(1, 'Amount required'),
});

type PayForm = z.infer<typeof paySchema>;

export default function TraineePaymentsPage() {
  const { toast } = useToast();
  const qc = useQueryClient();
  const { school } = useSchool();
  const { user } = useAuth();
  const [pendingPaymentId, setPendingPaymentId] = useState<string | null>(null);
  const [isPayModalOpen, setIsPayModalOpen] = useState(false);
  const [payingFor, setPayingFor] = useState<any>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [downloadingId, setDownloadingId] = useState<string | null>(null);

  const { data, isLoading } = useQuery({
    queryKey: ['trainee-payments'],
    queryFn: () => listMyPayments(),
  });

  const form = useForm<PayForm>({ resolver: zodResolver(paySchema) });

  const initiateMutation = useMutation({
    mutationFn: initiatePayment,
    onSuccess: (res) => {
      toast({ title: 'STK push sent', message: 'Enter your M-Pesa PIN on your phone to complete payment.', variant: 'success' });
      setPendingPaymentId(res.paymentId);
      setIsPayModalOpen(false);
      form.reset();
    },
    onError: (err) => setFormError(errorMessage(err)),
  });

  useEffect(() => {
    if (!pendingPaymentId) return;
    const interval = setInterval(async () => {
      try {
        const status = await getPaymentStatus(pendingPaymentId);
        if (status.status === 'completed') {
          setPendingPaymentId(null);
          toast({ title: 'Payment confirmed!', message: `Receipt: ${status.receiptNo}`, variant: 'success' });
          qc.invalidateQueries({ queryKey: ['trainee-payments'] });
          qc.invalidateQueries({ queryKey: ['finance-dashboard'] });
          qc.invalidateQueries({ queryKey: ['payments'] });
        } else if (status.status === 'failed') {
          setPendingPaymentId(null);
          toast({ title: 'Payment failed', message: 'M-Pesa request was cancelled or failed.', variant: 'danger' });
        }
      } catch {
      }
    }, 3000);
    return () => clearInterval(interval);
  }, [pendingPaymentId, qc, toast]);

  const openPayModal = (course: any) => {
    setPayingFor(course);
    setFormError(null);
    form.reset({
      phone: normalizePhoneInput((user as any)?.phone || ''),
      amount: (course.balanceCents / 100).toString(),
    });
    setIsPayModalOpen(true);
  };

  const onSubmit = form.handleSubmit((values) => {
    if (!payingFor) return;
    setFormError(null);
    const normalized = normalizePhoneInput(values.phone);
    if (normalized.length !== 12 || !normalized.startsWith('254')) {
      setFormError('Enter a valid Kenyan phone number (e.g. 254712345678 or 0712345678)');
      return;
    }
    initiateMutation.mutate({
      courseId: payingFor.courseId,
      amountCents: toCents(values.amount),
      phone: normalized,
    });
  });

  const handleDownload = async (paymentId: string, receiptNo: string) => {
    setDownloadingId(paymentId);
    try {
      const blob = await downloadMyReceipt(paymentId);
      downloadBlob(blob, `Receipt-${receiptNo}.pdf`);
    } catch (err) {
      toast({ title: 'Download failed', message: errorMessage(err), variant: 'danger' });
    } finally {
      setDownloadingId(null);
    }
  };

  if (isLoading) return <div className="p-12 flex justify-center"><Spinner size="lg" /></div>;

  const balances = data?.balances || { totalExpectedCents: 0, totalPaidCents: 0, totalBalanceCents: 0, courses: [] };
  const payments = data?.items || [];

  return (
    <div className="space-y-6 max-w-full overflow-hidden">
      <div>
        <h1 className="text-2xl font-bold text-text">Payments</h1>
        <p className="mt-1 text-sm text-text-muted">View your fee balances and pay via M-Pesa.</p>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <Card className="p-6">
          <p className="text-sm font-medium text-text-muted">Total Fees</p>
          <p className="mt-2 text-2xl font-bold text-text">{formatMoney(balances.totalExpectedCents, school?.currency)}</p>
        </Card>
        <Card className="p-6">
          <p className="text-sm font-medium text-text-muted">Paid</p>
          <p className="mt-2 text-2xl font-bold text-success">{formatMoney(balances.totalPaidCents, school?.currency)}</p>
        </Card>
        <Card className="p-6">
          <p className="text-sm font-medium text-text-muted">Balance</p>
          <p className="mt-2 text-2xl font-bold text-danger">{formatMoney(balances.totalBalanceCents, school?.currency)}</p>
        </Card>
      </div>

      {pendingPaymentId && (
        <Alert variant="info" title="Payment in progress">
          Check your phone for the M-Pesa prompt and enter your PIN. This page will update automatically.
        </Alert>
      )}

      <Card className="overflow-hidden">
        <div className="border-b border-border p-5">
          <h2 className="text-lg font-semibold text-text">Course Balances</h2>
        </div>
        <div className="w-full overflow-x-auto">
          <table className="w-full min-w-[700px] text-left text-sm">
            <thead className="bg-surface-muted">
              <tr>
                <th className="px-5 py-3 font-medium text-text-muted">Course</th>
                <th className="px-5 py-3 font-medium text-text-muted text-right">Fees</th>
                <th className="px-5 py-3 font-medium text-text-muted text-right">Paid</th>
                <th className="px-5 py-3 font-medium text-text-muted text-right">Balance</th>
                <th className="px-5 py-3 font-medium text-text-muted text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {balances.courses.map((c: any) => (
                <tr key={c.courseId} className="hover:bg-surface-muted">
                  <td className="px-5 py-3 font-medium text-text">{c.title}</td>
                  <td className="px-5 py-3 text-right font-mono text-text-muted">{formatMoney(c.expectedCents, school?.currency)}</td>
                  <td className="px-5 py-3 text-right font-mono text-success">{formatMoney(c.paidCents, school?.currency)}</td>
                  <td className="px-5 py-3 text-right font-mono font-bold">
                    <span className={c.balanceCents > 0 ? 'text-danger' : 'text-success'}>
                      {formatMoney(c.balanceCents, school?.currency)}
                    </span>
                  </td>
                  <td className="px-5 py-3 text-right">
                    {c.balanceCents > 0 && (
                      <Button variant="primary" size="sm" onClick={() => openPayModal(c)}>Pay Now</Button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {balances.courses.length === 0 && (
          <EmptyState title="No enrolled courses" description="You are not enrolled in any courses." />
        )}
      </Card>

      <Card className="overflow-hidden">
        <div className="border-b border-border p-5">
          <h2 className="text-lg font-semibold text-text">Payment History</h2>
        </div>
        <div className="w-full overflow-x-auto">
          <table className="w-full min-w-[800px] text-left text-sm">
            <thead className="bg-surface-muted">
              <tr>
                <th className="px-5 py-3 font-medium text-text-muted">Receipt</th>
                <th className="px-5 py-3 font-medium text-text-muted">Course</th>
                <th className="px-5 py-3 font-medium text-text-muted text-right">Amount</th>
                <th className="px-5 py-3 font-medium text-text-muted">Date</th>
                <th className="px-5 py-3 font-medium text-text-muted">Status</th>
                <th className="px-5 py-3 font-medium text-text-muted text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {payments.map((p: any) => (
                <tr key={p._id} className="hover:bg-surface-muted">
                  <td className="px-5 py-3 font-mono text-xs">{p.receiptNo}</td>
                  <td className="px-5 py-3 text-text">{p.course?.title || '—'}</td>
                  <td className="px-5 py-3 font-medium text-text">{formatMoney(p.amountCents, school?.currency)}</td>
                  <td className="px-5 py-3 text-text-muted">{new Date(p.paidAt || p.createdAt).toLocaleDateString()}</td>
                  <td className="px-5 py-3">
                    <Badge variant={
                      p.status === 'completed' ? 'success' :
                      p.status === 'pending' ? 'warning' :
                      p.status === 'failed' ? 'danger' : 'default'
                    }>
                      {p.status}
                    </Badge>
                  </td>
                  <td className="px-5 py-3 text-right">
                    {p.status === 'completed' && (
                      <Button
                        variant="outline"
                        size="sm"
                        loading={downloadingId === p._id}
                        onClick={() => handleDownload(p._id, p.receiptNo)}
                      >
                        Download Receipt
                      </Button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {payments.length === 0 && <EmptyState title="No payments yet" />}
      </Card>

      <Modal open={isPayModalOpen} onClose={() => !initiateMutation.isPending && setIsPayModalOpen(false)} title="Pay via M-Pesa">
        <form onSubmit={onSubmit} className="space-y-4">
          {payingFor && (
            <div className="rounded-lg bg-surface-muted p-4 border border-border">
              <p className="font-medium text-text">{payingFor.title}</p>
              <p className="text-sm text-text-muted mt-1">Balance: <span className="font-medium text-danger">{formatMoney(payingFor.balanceCents, school?.currency)}</span></p>
            </div>
          )}

          <FormField label="M-Pesa Phone Number" required error={form.formState.errors.phone?.message}>
            <Input {...form.register('phone')} placeholder="2547XXXXXXXX" />
          </FormField>

          <FormField label="Amount (KES)" required error={form.formState.errors.amount?.message}>
            <Input type="number" step="0.01" {...form.register('amount')} />
          </FormField>

          {formError && <Alert variant="danger">{formError}</Alert>}

          <div className="flex justify-end gap-2 pt-4 border-t border-border">
            <Button type="button" variant="ghost" onClick={() => setIsPayModalOpen(false)}>Cancel</Button>
            <Button type="submit" variant="primary" loading={initiateMutation.isPending}>Send M-Pesa Prompt</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}