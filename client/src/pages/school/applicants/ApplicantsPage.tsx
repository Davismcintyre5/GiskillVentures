import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { 
  listApplicants, acceptApplicant, rejectApplicant, 
  resendOfferLetter, admitApplicant, deleteApplicant 
} from '@/api/school/applicants';
import { downloadOfferLetter } from '@/api/public/offerLetter';
import { useToast } from '@/hooks/useToast';
import { errorMessage } from '@/utils/errorMessage';
import { downloadBlob } from '@/utils/download';
import { Card, Button, Badge, Spinner, EmptyState, Modal, Alert, Textarea, FormField } from '@/components/ui';

export default function ApplicantsPage() {
  const { toast } = useToast();
  const qc = useQueryClient();
  const [rejectId, setRejectId] = useState<string | null>(null);
  const [rejectReason, setRejectReason] = useState('');
  const [deleteId, setDeleteId] = useState<string | null>(null);

  const { data, isLoading } = useQuery({
    queryKey: ['applicants'],
    queryFn: () => listApplicants(),
  });

  const applicants = data?.items || [];

  const acceptMutation = useMutation({
    mutationFn: acceptApplicant,
    onSuccess: () => {
      toast({ title: 'Applicant accepted', message: 'Offer letter generated.', variant: 'success' });
      qc.invalidateQueries({ queryKey: ['applicants'] });
    },
    onError: (err) => toast({ title: 'Failed', message: errorMessage(err), variant: 'danger' }),
  });

  const rejectMutation = useMutation({
    mutationFn: ({ id, reason }: { id: string; reason: string }) => rejectApplicant(id, reason),
    onSuccess: () => {
      toast({ title: 'Applicant rejected', variant: 'success' });
      qc.invalidateQueries({ queryKey: ['applicants'] });
      setRejectId(null);
      setRejectReason('');
    },
    onError: (err) => toast({ title: 'Failed', message: errorMessage(err), variant: 'danger' }),
  });

  const resendMutation = useMutation({
    mutationFn: resendOfferLetter,
    onSuccess: () => toast({ title: 'Offer letter resent', variant: 'success' }),
    onError: (err) => toast({ title: 'Failed', message: errorMessage(err), variant: 'danger' }),
  });

  const downloadMutation = useMutation({
    mutationFn: downloadOfferLetter,
    onSuccess: (blob) => downloadBlob(blob, 'Offer-Letter.pdf'),
    onError: (err) => toast({ title: 'Download failed', message: errorMessage(err), variant: 'danger' }),
  });

  const admitMutation = useMutation({
    mutationFn: admitApplicant,
    onSuccess: () => {
      toast({ title: 'Admitted', message: 'Admission number generated.', variant: 'success' });
      qc.invalidateQueries({ queryKey: ['applicants'] });
    },
    onError: (err) => toast({ title: 'Failed', message: errorMessage(err), variant: 'danger' }),
  });

  const deleteMutation = useMutation({
    mutationFn: deleteApplicant,
    onSuccess: () => {
      toast({ title: 'Applicant deleted', variant: 'success' });
      qc.invalidateQueries({ queryKey: ['applicants'] });
      setDeleteId(null);
    },
    onError: (err) => toast({ title: 'Failed', message: errorMessage(err), variant: 'danger' }),
  });

  if (isLoading) return <div className="p-12 flex justify-center"><Spinner size="lg" /></div>;

  return (
    <div className="space-y-6 max-w-full overflow-hidden">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-text">Applicants</h1>
          <p className="mt-1 text-sm text-text-muted">Manage applications and admissions.</p>
        </div>
      </div>

      <Card className="overflow-hidden">
        <div className="w-full overflow-x-auto">
          <table className="w-full min-w-[800px] text-left text-sm">
            <thead className="bg-surface-muted">
              <tr>
                <th className="px-5 py-3 font-medium text-text-muted">Applicant</th>
                <th className="px-5 py-3 font-medium text-text-muted">Status</th>
                <th className="px-5 py-3 font-medium text-text-muted">Ref / Adm</th>
                <th className="px-5 py-3 font-medium text-text-muted text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {applicants.map((app: any) => (
                <tr key={app._id} className="hover:bg-surface-muted">
                  <td className="px-5 py-3">
                    <p className="font-medium text-text">{app.name}</p>
                    <p className="text-xs text-text-muted">{app.email}</p>
                    <p className="text-xs text-text-muted">{app.phone}</p>
                  </td>
                  <td className="px-5 py-3">
                    <Badge variant={
                      app.status === 'accepted' ? 'success' : 
                      app.status === 'rejected' ? 'danger' : 'default'
                    }>
                      {app.status}
                    </Badge>
                  </td>
                  <td className="px-5 py-3">
                    {app.referenceNumber && <p className="font-mono text-xs">{app.referenceNumber}</p>}
                    {app.traineeId && <Badge variant="info" className="mt-1">Admitted</Badge>}
                  </td>
                  <td className="px-5 py-3 text-right space-x-2">
                    {app.traineeId ? (
                      <Button variant="outline" size="sm" disabled>
                        Complete
                      </Button>
                    ) : (
                      <>
                        {app.status === 'pending' && (
                          <>
                            <Button variant="primary" size="sm" onClick={() => acceptMutation.mutate(app._id)}>
                              Accept
                            </Button>
                            <Button variant="danger" size="sm" onClick={() => setRejectId(app._id)}>
                              Reject
                            </Button>
                          </>
                        )}

                        {app.status === 'accepted' && (
                          <>
                            <Button variant="outline" size="sm" onClick={() => downloadMutation.mutate(app.referenceNumber)}>
                              Download
                            </Button>
                            <Button variant="outline" size="sm" onClick={() => resendMutation.mutate(app._id)}>
                              Resend
                            </Button>
                            <Button variant="accent" size="sm" onClick={() => admitMutation.mutate(app._id)}>
                              Admit
                            </Button>
                          </>
                        )}

                        <Button variant="ghost" size="sm" onClick={() => setDeleteId(app._id)}>
                          Delete
                        </Button>
                      </>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {applicants.length === 0 && (
          <EmptyState title="No applicants found" />
        )}
      </Card>

      <Modal open={!!rejectId} onClose={() => setRejectId(null)} title="Reject Application">
        <div className="space-y-4">
          <Alert variant="warning" title="Note">
            The applicant will be notified via email and SMS.
          </Alert>
          <FormField label="Reason for rejection">
            <Textarea 
              rows={3} 
              value={rejectReason} 
              onChange={(e) => setRejectReason(e.target.value)} 
              placeholder="e.g., Did not meet entry requirements..."
            />
          </FormField>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="ghost" onClick={() => setRejectId(null)}>Cancel</Button>
            <Button 
              variant="danger" 
              onClick={() => rejectMutation.mutate({ id: rejectId as string, reason: rejectReason })}
              loading={rejectMutation.isPending}
            >
              Reject Application
            </Button>
          </div>
        </div>
      </Modal>

      <Modal open={!!deleteId} onClose={() => setDeleteId(null)} title="Delete Applicant">
        <Alert variant="danger" title="Warning">
          This will permanently delete the applicant record. This action cannot be undone.
        </Alert>
        <div className="flex justify-end gap-2 pt-4">
          <Button variant="ghost" onClick={() => setDeleteId(null)}>Cancel</Button>
          <Button 
            variant="danger" 
            onClick={() => deleteMutation.mutate(deleteId as string)}
            loading={deleteMutation.isPending}
          >
            Delete Permanently
          </Button>
        </div>
      </Modal>
    </div>
  );
}