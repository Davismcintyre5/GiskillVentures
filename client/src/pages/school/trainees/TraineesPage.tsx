import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Link, useNavigate } from 'react-router-dom';
import { listTrainees, deleteTrainee } from '@/api/school/trainees';
import { QUERY_KEYS } from '@/utils/constants';
import { useToast } from '@/hooks/useToast';
import { errorMessage } from '@/utils/errorMessage';
import { useState } from 'react';
import { Card, Button, Spinner, EmptyState, Badge, Modal, Alert } from '@/components/ui';

export default function TraineesPage() {
  const navigate = useNavigate();
  const { toast } = useToast();
  const qc = useQueryClient();
  const [deleteConfirmId, setDeleteConfirmId] = useState<string | null>(null);

  const { data, isLoading } = useQuery({
    queryKey: QUERY_KEYS.STUDENTS,
    queryFn: () => listTrainees(),
  });

  const deleteMutation = useMutation({
    mutationFn: deleteTrainee,
    onSuccess: () => {
      toast({ title: 'Trainee deleted', variant: 'success' });
      qc.invalidateQueries({ queryKey: QUERY_KEYS.STUDENTS });
      setDeleteConfirmId(null);
    },
    onError: (err) => toast({ title: 'Failed', message: errorMessage(err), variant: 'danger' }),
  });

  if (isLoading) return <div className="p-12 flex justify-center"><Spinner size="lg" /></div>;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-text">Trainees</h1>
          <p className="mt-1 text-sm text-text-muted">Manage trainee records and enrollments.</p>
        </div>
        <Link to="new">
          <Button variant="primary" className="w-full sm:w-auto">Add Trainee</Button>
        </Link>
      </div>

      <Card className="overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[760px] text-left text-sm">
            <thead className="bg-surface-muted">
              <tr>
                <th className="px-5 py-3 font-medium text-text-muted">Name</th>
                <th className="px-5 py-3 font-medium text-text-muted">Admission No.</th>
                <th className="px-5 py-3 font-medium text-text-muted">Adm Type</th>
                <th className="px-5 py-3 font-medium text-text-muted">Portal Account</th>
                <th className="px-5 py-3 font-medium text-text-muted">Status</th>
                <th className="px-5 py-3 font-medium text-text-muted text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {data?.items?.map((trainee: any) => (
                <tr key={trainee._id} className="hover:bg-surface-muted">
                  <td className="px-5 py-3">
                    <p className="font-medium text-text">{trainee.name}</p>
                    <p className="text-xs text-text-muted">{trainee.email}</p>
                  </td>
                  <td className="px-5 py-3">
                    <p className="font-mono text-xs font-medium text-text">{trainee.admissionNumber}</p>
                  </td>
                  <td className="px-5 py-3">
                    <Badge variant={trainee.admissionSource === 'online' ? 'info' : 'default'}>
                      {trainee.admissionSource === 'online' ? 'Online' : 'Manual'}
                    </Badge>
                  </td>
                  <td className="px-5 py-3">
                    <Badge variant={trainee.userId ? 'success' : 'default'}>
                      {trainee.userId ? 'Yes' : 'No'}
                    </Badge>
                  </td>
                  <td className="px-5 py-3">
                    <Badge variant={trainee.isActive ? 'success' : 'danger'}>
                      {trainee.isActive ? 'Active' : 'Inactive'}
                    </Badge>
                  </td>
                  <td className="px-5 py-3 text-right space-x-2">
                    <Button variant="outline" size="sm" onClick={() => navigate(trainee._id)}>
                      View
                    </Button>
                    <Button variant="danger" size="sm" onClick={() => setDeleteConfirmId(trainee._id)}>
                      Delete
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {data?.items?.length === 0 && <EmptyState title="No trainees found" />}
      </Card>

      <Modal open={!!deleteConfirmId} onClose={() => setDeleteConfirmId(null)} title="Delete Trainee">
        <Alert variant="danger" title="Warning">
          This will permanently delete the trainee record and all associated enrollments. This action cannot be undone.
        </Alert>
        <div className="flex justify-end gap-2 pt-4">
          <Button variant="ghost" onClick={() => setDeleteConfirmId(null)}>Cancel</Button>
          <Button 
            variant="danger" 
            onClick={() => deleteMutation.mutate(deleteConfirmId as string)}
            loading={deleteMutation.isPending}
          >
            Delete Permanently
          </Button>
        </div>
      </Modal>
    </div>
  );
}