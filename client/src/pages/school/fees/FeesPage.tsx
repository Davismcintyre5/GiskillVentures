import { useState, useMemo, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { getTraineeBalances } from '@/api/school/trainees';
import {
  recordManualPayment,
  initiateAdminStkPayment,
  getAdminPaymentStatus,
  listPayments,
  downloadReceiptBlob,
} from '@/api/school/payments';
import { listMethods as listPaymentMethods } from '@/api/school/paymentMethods';
import { listCourses } from '@/api/school/courses';
import { QUERY_KEYS } from '@/utils/constants';
import { useToast } from '@/hooks/useToast';
import { errorMessage } from '@/utils/errorMessage';
import { formatMoney, toCents } from '@/utils/formatMoney';
import { downloadBlob, printBlob } from '@/utils/download';
import { Card, Button, Input, FormField, Select, Badge, Modal, Spinner, EmptyState, Alert } from '@/components/ui';

const paymentSchema = z.object({
  traineeId: z.string().min(1, 'Trainee required'),
  courseId: z.string().min(1, 'Course required'),
  amount: z.string().min(1, 'Amount required'),
  methodId: z.string().min(1, 'Method required'),
  reference: z.string().optional(),
  phone: z.string().optional(),
});

export default function FeesPage() {
  const { toast } = useToast();
  const qc = useQueryClient();
  
  // Search states
  const [traineeSearch, setTraineeSearch] = useState('');
  const [historySearch, setHistorySearch] = useState('');

  // Modal states
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedTrainee, setSelectedTrainee] = useState<any>(null);
  const [formError, setFormError] = useState<string | null>(null);
  
  // Post-payment state
  const [successPayment, setSuccessPayment] = useState<any>(null);
  const [isDownloading, setIsDownloading] = useState<string | null>(null);
  const [pendingPaymentId, setPendingPaymentId] = useState<string | null>(null);

  // Queries
  const { data: dashboardData, isLoading, isError, error } = useQuery({ 
    queryKey: ['finance-dashboard'], 
    queryFn: getTraineeBalances 
  });

  const { data: paymentsData } = useQuery({ 
    queryKey: [QUERY_KEYS.PAYMENTS], 
    queryFn: () => listPayments() 
  });

  const [showUnresolvedPayments, setShowUnresolvedPayments] = useState(false);
  const {
    data: unresolvedPayments,
    isLoading: isLoadingUnresolvedPayments,
    isError: isUnresolvedPaymentsError,
    error: unresolvedPaymentsError,
  } = useQuery({
    queryKey: [QUERY_KEYS.PAYMENTS, 'failed-pending'],
    queryFn: async () => {
      const [failed, pending] = await Promise.all([
        listPayments({ status: 'failed', limit: 100 }),
        listPayments({ status: 'pending', limit: 100 }),
      ]);
      return [...failed.items, ...pending.items].sort(
        (a: any, b: any) =>
          new Date(b.paidAt || b.createdAt).getTime() - new Date(a.paidAt || a.createdAt).getTime(),
      );
    },
    enabled: showUnresolvedPayments,
  });

  const { data: methodsData } = useQuery({ queryKey: [QUERY_KEYS.PAYMENT_METHODS], queryFn: () => listPaymentMethods() });
  const { data: coursesData } = useQuery({ queryKey: [QUERY_KEYS.COURSES], queryFn: () => listCourses() });

  const payments = useMemo(() => paymentsData?.items || [], [paymentsData]);
  const methods = methodsData || [];
  const courses = coursesData?.items || (Array.isArray(coursesData) ? coursesData : []);
  const activeMethods = methods.filter((m: any) => m.isActive);

  const form = useForm({
    resolver: zodResolver(paymentSchema),
    defaultValues: { traineeId: '', courseId: '', amount: '', methodId: '', reference: '', phone: '' }
  });

  const recordMutation = useMutation({
    mutationFn: recordManualPayment,
    onSuccess: (data) => {
      toast({ title: 'Payment recorded', variant: 'success' });
      qc.invalidateQueries({ queryKey: ['finance-dashboard'] });
      qc.invalidateQueries({ queryKey: [QUERY_KEYS.PAYMENTS] });
      setIsModalOpen(false);
      form.reset();
      setSelectedTrainee(null);
      setFormError(null);
      setSuccessPayment(data);
    },
    onError: (err) => setFormError(errorMessage(err)),
  });

  const stkMutation = useMutation({
    mutationFn: initiateAdminStkPayment,
    onSuccess: (data) => {
      toast({
        title: 'STK prompt sent',
        message: `Approve it on the trainee's phone. Receipt reference: ${data.receiptNo}`,
        variant: 'success',
      });
      setPendingPaymentId(data.paymentId);
      setIsModalOpen(false);
      form.reset();
      setSelectedTrainee(null);
      setFormError(null);
      qc.invalidateQueries({ queryKey: ['finance-dashboard'] });
      qc.invalidateQueries({ queryKey: [QUERY_KEYS.PAYMENTS] });
    },
    onError: async (err) => {
      setFormError(errorMessage(err));
      await qc.invalidateQueries({ queryKey: [QUERY_KEYS.PAYMENTS] });
    },
  });

  const pendingPaymentQuery = useQuery({
    queryKey: ['admin-stk-payment-status', pendingPaymentId],
    queryFn: () => getAdminPaymentStatus(pendingPaymentId as string),
    enabled: Boolean(pendingPaymentId),
    refetchInterval: (query) => {
      const status = query.state.data?.status;
      return status === 'completed' || status === 'failed' || status === 'voided' ? false : 3000;
    },
  });

  useEffect(() => {
    const status = pendingPaymentQuery.data;
    if (!status || !pendingPaymentId) return;

    if (status.status === 'completed') {
      setPendingPaymentId(null);
      setSuccessPayment({
        _id: status.paymentId,
        receiptNo: status.receiptNo,
        amountCents: status.amountCents,
      });
      toast({ title: 'Payment confirmed', message: `M-Pesa receipt: ${status.mpesaReceiptNo || status.receiptNo}`, variant: 'success' });
      qc.invalidateQueries({ queryKey: ['finance-dashboard'] });
      qc.invalidateQueries({ queryKey: [QUERY_KEYS.PAYMENTS] });
    } else if (status.status === 'failed') {
      setPendingPaymentId(null);
      toast({ title: 'STK payment failed', message: 'The prompt was cancelled or the payment could not be completed.', variant: 'danger' });
      qc.invalidateQueries({ queryKey: [QUERY_KEYS.PAYMENTS] });
    }
  }, [pendingPaymentId, pendingPaymentQuery.data, qc, toast]);

  const handleOpenModal = (trainee: any) => {
    setSelectedTrainee(trainee);
    
    let defaultCourseId = '';
    if (trainee.courses.length === 1) {
      const matchingCourse = courses.find((c: any) => c.title === trainee.courses[0]);
      if (matchingCourse) defaultCourseId = matchingCourse._id;
    }

    form.reset({
      traineeId: trainee.trainee._id,
      amount: trainee.balance > 0 ? (trainee.balance / 100).toString() : '',
      reference: '',
      methodId: '',
      courseId: defaultCourseId,
      phone: trainee.trainee.phone || '',
    });
    
    setIsModalOpen(true);
  };

  const onSubmit = form.handleSubmit((v) => {
    setFormError(null);
    const selectedMethod = methods.find((method) => method._id === v.methodId);
    if (selectedMethod?.code === 'mpesa_stk') {
      if (!v.phone?.trim()) {
        setFormError('Enter the trainee phone number for the M-Pesa prompt.');
        return;
      }
      if (toCents(v.amount) % 100 !== 0) {
        setFormError('M-Pesa STK payments must be a whole KES amount.');
        return;
      }
      stkMutation.mutate({
        traineeId: v.traineeId,
        courseId: v.courseId,
        amountCents: toCents(v.amount),
        methodId: v.methodId,
        phone: v.phone.trim(),
      });
      return;
    }
    recordMutation.mutate({ ...v, amountCents: toCents(v.amount) });
  });

  const handleDownload = async (paymentId: string, receiptNo: string) => {
    setIsDownloading(paymentId);
    try {
      const blob = await downloadReceiptBlob(paymentId);
      downloadBlob(blob, `Receipt-${receiptNo}.pdf`);
    } catch (err) {
      toast({ title: 'Download failed', message: errorMessage(err), variant: 'danger' });
    } finally {
      setIsDownloading(null);
    }
  };

  const handlePrint = async (paymentId: string) => {
    try {
      const blob = await downloadReceiptBlob(paymentId);
      printBlob(blob);
    } catch (err) {
      toast({ title: 'Print failed', message: errorMessage(err), variant: 'danger' });
    }
  };

  // Derived filtered data
  const totalRevenueCents = dashboardData?.totalRevenueCents ?? 0;
  const totalOutstandingCents = dashboardData?.totalOutstandingCents ?? 0;
  const ledgers = dashboardData?.ledgers ?? [];

  const filteredLedgers = useMemo(() => {
    if (!ledgers) return [];
    if (!traineeSearch.trim()) return ledgers;
    const term = traineeSearch.toLowerCase();
    return ledgers.filter((row: any) => 
      row.trainee.name.toLowerCase().includes(term) || 
      row.trainee.admissionNumber.toLowerCase().includes(term)
    );
  }, [ledgers, traineeSearch]);

  const filteredPayments = useMemo(() => {
    const visiblePayments = showUnresolvedPayments
      ? unresolvedPayments || []
      : payments.filter((payment: any) => !['failed', 'pending'].includes(payment.status));
    if (!historySearch.trim()) return visiblePayments;
    const term = historySearch.toLowerCase();
    return visiblePayments.filter((p: any) =>
      p.receiptNo.toLowerCase().includes(term) ||
      (p.trainee?.name || '').toLowerCase().includes(term) ||
      (p.trainee?.admissionNumber || '').toLowerCase().includes(term)
    );
  }, [payments, unresolvedPayments, showUnresolvedPayments, historySearch]);

  if (isLoading) return <div className="p-12 flex justify-center"><Spinner size="lg" /></div>;
  if (isError) return <div className="p-12"><Alert variant="danger" title="Error">{errorMessage(error)}</Alert></div>;

  return (
    <div className="space-y-8">
      {/* 1. Header & KPIs */}
      <div>
        <h1 className="text-2xl font-bold text-text">Fees & Finance</h1>
        <p className="mt-1 text-sm text-text-muted">Monitor revenue, outstanding balances, and record payments.</p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <Card className="p-6 bg-primary text-primary-fg border-none">
          <p className="text-sm font-medium text-primary-fg/80 uppercase tracking-wider">Total Revenue Collected</p>
          <p className="mt-2 text-3xl font-bold">{formatMoney(totalRevenueCents || 0)}</p>
        </Card>
        <Card className="p-6 bg-warning/10 border-warning/20">
          <p className="text-sm font-medium text-warning uppercase tracking-wider">Total Outstanding Fees</p>
          <p className="mt-2 text-3xl font-bold text-warning">{formatMoney(totalOutstandingCents || 0)}</p>
        </Card>
      </div>

      {/* 2. Trainee Balances */}
      <Card className="overflow-hidden">
        <div className="flex flex-col gap-4 border-b border-border p-5 sm:flex-row sm:items-center sm:justify-between">
          <h2 className="text-lg font-semibold text-text">Trainee Balances</h2>
          <Input 
            placeholder="Search by name or adm no..." 
            value={traineeSearch}
            onChange={(e) => setTraineeSearch(e.target.value)}
            className="max-w-xs"
          />
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-surface-muted">
              <tr>
                <th className="px-5 py-3 font-medium text-text-muted">Trainee</th>
                <th className="px-5 py-3 font-medium text-text-muted">Courses</th>
                <th className="px-5 py-3 font-medium text-text-muted text-right">Expected</th>
                <th className="px-5 py-3 font-medium text-text-muted text-right">Paid</th>
                <th className="px-5 py-3 font-medium text-text-muted text-right">Balance</th>
                <th className="px-5 py-3 font-medium text-text-muted text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {filteredLedgers.map((row: any) => (
                <tr key={row.trainee._id} className="hover:bg-surface-muted">
                  <td className="px-5 py-3">
                    <p className="font-medium text-text">{row.trainee.name}</p>
                    <p className="text-xs text-text-muted">{row.trainee.admissionNumber}</p>
                  </td>
                  <td className="px-5 py-3 text-text-muted">
                    <ul className="list-disc list-inside text-xs">
                      {row.courses.map((c: string, i: number) => <li key={i}>{c}</li>)}
                    </ul>
                  </td>
                  <td className="px-5 py-3 text-right font-mono text-text-muted">{formatMoney(row.expectedFees)}</td>
                  <td className="px-5 py-3 text-right font-mono text-success">{formatMoney(row.totalPaid)}</td>
                  <td className="px-5 py-3 text-right font-mono font-bold">
                    <span className={row.balance > 0 ? 'text-danger' : 'text-success'}>
                      {formatMoney(row.balance)}
                    </span>
                  </td>
                  <td className="px-5 py-3 text-right">
                    <Button 
                      variant={row.balance > 0 ? 'primary' : 'outline'} 
                      size="sm" 
                      onClick={() => handleOpenModal(row)}
                    >
                      {row.balance > 0 ? 'Record Payment' : 'View / Pay'}
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {filteredLedgers.length === 0 && <EmptyState title="No matching trainee balances" />}
      </Card>

      {/* 3. Transaction History */}
      <Card className="overflow-hidden">
        <div className="flex flex-col gap-4 border-b border-border p-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3">
            <h2 className="text-lg font-semibold text-text">
              {showUnresolvedPayments ? 'Failed & Pending Payments' : 'Transaction History'}
            </h2>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setShowUnresolvedPayments((showing) => !showing)}
            >
              {showUnresolvedPayments ? 'Transaction History' : 'Failed & Pending'}
            </Button>
          </div>
          <Input 
            placeholder="Search by receipt or trainee..." 
            value={historySearch}
            onChange={(e) => setHistorySearch(e.target.value)}
            className="max-w-xs"
          />
        </div>
        {showUnresolvedPayments && isLoadingUnresolvedPayments ? (
          <div className="p-8 flex justify-center"><Spinner size="md" /></div>
        ) : showUnresolvedPayments && isUnresolvedPaymentsError ? (
          <div className="p-5">
            <Alert variant="danger" title="Could not load pending or failed payments">
              {errorMessage(unresolvedPaymentsError)}
            </Alert>
          </div>
        ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-surface-muted">
              <tr>
                <th className="px-5 py-3 font-medium text-text-muted">Receipt No</th>
                <th className="px-5 py-3 font-medium text-text-muted">Trainee</th>
                <th className="px-5 py-3 font-medium text-text-muted">Amount</th>
                <th className="px-5 py-3 font-medium text-text-muted">Date</th>
                <th className="px-5 py-3 font-medium text-text-muted">Status</th>
                <th className="px-5 py-3 font-medium text-text-muted text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {filteredPayments.map((p: any) => (
                <tr key={p._id} className="hover:bg-surface-muted">
                  <td className="px-5 py-3 font-mono text-xs">{p.receiptNo}</td>
                  <td className="px-5 py-3">
                    <p className="font-medium text-text">{p.trainee?.name || 'Unknown'}</p>
                    <p className="text-xs text-text-muted">{p.trainee?.admissionNumber}</p>
                  </td>
                  <td className="px-5 py-3 font-medium text-text">{formatMoney(p.amountCents)}</td>
                  <td className="px-5 py-3 text-text-muted">
                    {p.paidAt || p.createdAt ? new Date(p.paidAt || p.createdAt).toLocaleDateString() : '—'}
                  </td>
                  <td className="px-5 py-3">
                    <Badge variant={p.status === 'completed' ? 'success' : 'danger'}>{p.status}</Badge>
                  </td>
                  <td className="px-5 py-3 text-right space-x-2">
                    {p.status === 'completed' && (
                      <>
                        <Button 
                          variant="outline" 
                          size="sm" 
                          loading={isDownloading === p._id}
                          onClick={() => handleDownload(p._id, p.receiptNo)}
                        >
                          Download
                        </Button>
                        <Button 
                          variant="outline" 
                          size="sm" 
                          onClick={() => handlePrint(p._id)}
                        >
                          Print
                        </Button>
                      </>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        )}
        {(!showUnresolvedPayments || (!isLoadingUnresolvedPayments && !isUnresolvedPaymentsError)) && filteredPayments.length === 0 && (
          <EmptyState title={showUnresolvedPayments ? 'No pending or failed payments' : 'No matching transactions'} />
        )}
      </Card>

      {/* Payment Modal */}
      <Modal open={isModalOpen} onClose={() => !recordMutation.isPending && !stkMutation.isPending && setIsModalOpen(false)} title="Record Payment">
        <form onSubmit={onSubmit} className="space-y-4">
          {selectedTrainee && (
            <div className="bg-surface-muted p-4 rounded-md mb-4 border border-border">
              <p className="font-semibold text-text">{selectedTrainee.trainee.name}</p>
              <p className="text-sm text-text-muted">{selectedTrainee.trainee.admissionNumber}</p>
              <div className="flex gap-4 mt-2 text-sm">
                <p>Paid: <span className="font-medium text-success">{formatMoney(selectedTrainee.totalPaid)}</span></p>
                <p>Balance: <span className="font-medium text-danger">{formatMoney(selectedTrainee.balance)}</span></p>
              </div>
            </div>
          )}

          <FormField label="Course" required error={form.formState.errors.courseId?.message}>
            <Select 
              placeholder="-- Select course --"
              options={courses
                .filter((c: any) => selectedTrainee?.courses.includes(c.title))
                .map((c: any) => ({ value: c._id, label: c.title }))
              } 
              {...form.register('courseId')} 
            />
            <input type="hidden" {...form.register('traineeId')} />
          </FormField>

          <div className="grid gap-4 sm:grid-cols-2">
            <FormField label="Amount (KES)" required error={form.formState.errors.amount?.message}>
              <Input
                type="number"
                step={methods.find((method) => method._id === form.watch('methodId'))?.code === 'mpesa_stk' ? '1' : '0.01'}
                {...form.register('amount')}
              />
            </FormField>
            <FormField label="Payment Method" required error={form.formState.errors.methodId?.message}>
              <Select 
                placeholder="Select method"
                options={activeMethods.map((method: any) => ({
                  value: method._id,
                  label: method.code === 'paystack' ? `${method.name} (service payments only)` : method.name,
                  disabled: method.code === 'paystack',
                }))}
                {...form.register('methodId')} 
              />
            </FormField>
          </div>

          {methods.find((method) => method._id === form.watch('methodId'))?.code === 'mpesa_stk' ? (
            <>
              <FormField label="M-Pesa phone number" required>
                <Input type="tel" placeholder="e.g. 0712 345 678" {...form.register('phone')} />
              </FormField>
              <p className="text-xs text-text-muted">
                The amount and trainee details are filled from this payment form. The receipt number and M-Pesa receipt are added automatically after confirmation.
              </p>
            </>
          ) : (
            <FormField label="Reference / Code">
              <Input {...form.register('reference')} placeholder="e.g. Bank ref, M-Pesa code" />
            </FormField>
          )}

          {formError && <Alert variant="danger">{formError}</Alert>}

          <div className="flex justify-end gap-2 pt-4 border-t border-border">
            <Button type="button" variant="ghost" disabled={recordMutation.isPending || stkMutation.isPending} onClick={() => setIsModalOpen(false)}>Cancel</Button>
            <Button type="submit" variant="primary" loading={recordMutation.isPending || stkMutation.isPending}>
              {methods.find((method) => method._id === form.watch('methodId'))?.code === 'mpesa_stk' ? 'Send STK Push' : 'Save Payment'}
            </Button>
          </div>
        </form>
      </Modal>

      {pendingPaymentId && (
        <Alert variant={pendingPaymentQuery.isError ? 'warning' : 'info'} title="Waiting for M-Pesa confirmation">
          {pendingPaymentQuery.isError
            ? 'Could not refresh the payment status. The payment remains pending; refresh transaction history to check again.'
            : 'The STK prompt has been sent. This page will update when the callback confirms the payment.'}
        </Alert>
      )}

      {/* Success Overlay */}
      <Modal open={!!successPayment} onClose={() => setSuccessPayment(null)} title="Payment Successful">
        <div className="text-center space-y-6 py-4">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-success/20 text-success">
            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="h-8 w-8">
              <path strokeLinecap="round" strokeLinejoin="round" d="M4.5 12.75l6 6 9-13.5" />
            </svg>
          </div>
          
          <div>
            <h3 className="text-xl font-bold text-text">Payment Recorded</h3>
            <p className="text-sm text-text-muted mt-1">Receipt: {successPayment?.receiptNo}</p>
            <p className="text-2xl font-bold text-primary mt-2">{formatMoney(successPayment?.amountCents || 0)}</p>
          </div>

          <div className="flex flex-col gap-2 sm:flex-row sm:justify-center pt-4 border-t border-border">
            <Button 
              variant="outline" 
              onClick={() => handleDownload(successPayment._id, successPayment.receiptNo)}
            >
              Download Receipt
            </Button>
            <Button 
              variant="primary" 
              onClick={() => handlePrint(successPayment._id)}
            >
              Print Receipt
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}