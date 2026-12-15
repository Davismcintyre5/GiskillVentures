import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import {
  listStaff,
  createStaff,
  toggleStaffStatus,
  deleteStaff,
  type Staff,
} from '@/api/school/staff';
import { QUERY_KEYS } from '@/utils/constants';
import { useToast } from '@/hooks/useToast';
import { errorMessage } from '@/utils/errorMessage';
import {
  Card,
  Button,
  Input,
  FormField,
  Select,
  Badge,
  Modal,
  Alert,
  Spinner,
  EmptyState,
} from '@/components/ui';

const staffSchema = z.object({
  name: z.string().min(2, 'Name required'),
  email: z.string().email('Invalid email'),
  phone: z.string().optional(),
  role: z.enum(['admin', 'accountant', 'trainer', '']).superRefine((role, ctx) => {
    if (!role) ctx.addIssue({ code: 'custom', message: 'Role required' });
  }),
});

type StaffForm = z.infer<typeof staffSchema>;

export default function StaffPage() {
  const { toast } = useToast();
  const qc = useQueryClient();
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [deleteConfirmId, setDeleteConfirmId] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);

  const { data, isLoading } = useQuery({
    queryKey: QUERY_KEYS.STAFF,
    queryFn: () => listStaff(),
  });

  const staffList: Staff[] = data?.items ?? [];

  const form = useForm<StaffForm>({
    resolver: zodResolver(staffSchema),
    defaultValues: { name: '', email: '', phone: '', role: '' },
  });

  const createMutation = useMutation({
    mutationFn: createStaff,
    onSuccess: () => {
      toast({ title: 'Staff created', message: 'Credentials sent via email.', variant: 'success' });
      qc.invalidateQueries({ queryKey: QUERY_KEYS.STAFF });
      setIsModalOpen(false);
      form.reset();
      setFormError(null);
    },
    onError: (err: unknown) => {
      const msg = errorMessage(err);
      setFormError(msg);
      toast({ title: 'Failed', message: msg, variant: 'danger' });
    },
  });

  const toggleMutation = useMutation({
    mutationFn: toggleStaffStatus,
    onSuccess: (result) => {
      qc.invalidateQueries({ queryKey: QUERY_KEYS.STAFF });
      toast({
        title: result?.isActive ? 'Staff activated' : 'Staff deactivated',
        variant: 'success',
      });
    },
    onError: (err: unknown) =>
      toast({ title: 'Failed', message: errorMessage(err), variant: 'danger' }),
  });

  const deleteMutation = useMutation({
    mutationFn: deleteStaff,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: QUERY_KEYS.STAFF });
      toast({ title: 'Staff permanently deleted', variant: 'success' });
      setDeleteConfirmId(null);
    },
    onError: (err: unknown) =>
      toast({ title: 'Failed', message: errorMessage(err), variant: 'danger' }),
  });

  const openAddModal = () => {
    setFormError(null);
    form.reset();
    setIsModalOpen(true);
  };

  const closeAddModal = () => {
    setIsModalOpen(false);
    setFormError(null);
  };

  const onSubmit = form.handleSubmit((values) => {
    setFormError(null);
    createMutation.mutate(values);
  });

  if (isLoading) {
    return (
      <div className="p-12 flex justify-center">
        <Spinner size="lg" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-text">Staff Management</h1>
          <p className="mt-1 text-sm text-text-muted">Manage trainers, admins, and accountants.</p>
        </div>
        <Button variant="primary" onClick={openAddModal} className="w-full sm:w-auto">
          Add Staff
        </Button>
      </div>

      {staffList.length === 0 ? (
        <Card>
          <EmptyState title="No staff found" />
        </Card>
      ) : (
        <>
          <div className="space-y-3 lg:hidden">
            {staffList.map((staff) => (
              <Card key={staff._id} className="space-y-4">
                <div className="min-w-0">
                  <p className="break-words font-medium text-text">{staff.name}</p>
                  <p className="break-all text-xs text-text-muted">{staff.email}</p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <Badge variant="info">{staff.role}</Badge>
                  <Badge variant={staff.isActive ? 'success' : 'danger'}>
                    {staff.isActive ? 'Active' : 'Inactive'}
                  </Badge>
                </div>
                <p className="break-words text-xs text-text-muted">
                  <span className="font-medium">Last login: </span>
                  {staff.lastLoginAt ? new Date(staff.lastLoginAt).toLocaleString() : 'Never'}
                </p>
                <div className="flex flex-wrap gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    className="min-w-0 flex-1"
                    loading={toggleMutation.isPending && toggleMutation.variables === staff._id}
                    onClick={() => toggleMutation.mutate(staff._id)}
                  >
                    {staff.isActive ? 'Deactivate' : 'Activate'}
                  </Button>
                  <Button
                    variant="danger"
                    size="sm"
                    className="min-w-0 flex-1"
                    onClick={() => setDeleteConfirmId(staff._id)}
                  >
                    Delete
                  </Button>
                </div>
              </Card>
            ))}
          </div>

          <Card className="hidden overflow-hidden p-0 lg:block">
            <div className="w-full overflow-x-auto">
              <table className="w-full min-w-[780px] text-left text-sm">
                <thead className="bg-surface-muted">
                  <tr>
                    <th className="px-5 py-3 font-medium text-text-muted">Name</th>
                    <th className="px-5 py-3 font-medium text-text-muted">Role</th>
                    <th className="px-5 py-3 font-medium text-text-muted">Status</th>
                    <th className="px-5 py-3 font-medium text-text-muted">Last login</th>
                    <th className="px-5 py-3 text-right font-medium text-text-muted">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {staffList.map((staff) => (
                    <tr key={staff._id} className="hover:bg-surface-muted">
                      <td className="px-5 py-3">
                        <p className="font-medium text-text">{staff.name}</p>
                        <p className="text-xs text-text-muted">{staff.email}</p>
                      </td>
                      <td className="px-5 py-3">
                        <Badge variant="info">{staff.role}</Badge>
                      </td>
                      <td className="px-5 py-3">
                        <Badge variant={staff.isActive ? 'success' : 'danger'}>
                          {staff.isActive ? 'Active' : 'Inactive'}
                        </Badge>
                      </td>
                      <td className="whitespace-nowrap px-5 py-3 text-text-muted">
                        {staff.lastLoginAt ? new Date(staff.lastLoginAt).toLocaleString() : 'Never'}
                      </td>
                      <td className="space-x-2 px-5 py-3 text-right">
                        <Button
                          variant="outline"
                          size="sm"
                          loading={toggleMutation.isPending && toggleMutation.variables === staff._id}
                          onClick={() => toggleMutation.mutate(staff._id)}
                        >
                          {staff.isActive ? 'Deactivate' : 'Activate'}
                        </Button>
                        <Button
                          variant="danger"
                          size="sm"
                          onClick={() => setDeleteConfirmId(staff._id)}
                        >
                          Delete
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        </>
      )}

      {/* Add Staff Modal */}
      <Modal open={isModalOpen} onClose={closeAddModal} title="Add Staff Member">
        <form onSubmit={onSubmit} className="space-y-4">
          <FormField label="Full Name" required>
            <Input {...form.register('name')} />
            {form.formState.errors.name && (
              <p className="mt-1 text-xs text-danger">{form.formState.errors.name.message}</p>
            )}
          </FormField>

          <FormField label="Email" required>
            <Input type="email" {...form.register('email')} />
            {form.formState.errors.email && (
              <p className="mt-1 text-xs text-danger">{form.formState.errors.email.message}</p>
            )}
          </FormField>

          <FormField label="Phone">
            <Input {...form.register('phone')} />
          </FormField>

          <FormField label="Role" required>
            <Select
              placeholder="-- Select role --"
              options={[
                { value: 'trainer', label: 'Trainer' },
                { value: 'admin', label: 'Admin' },
                { value: 'accountant', label: 'Accountant' },
              ]}
              {...form.register('role')}
            />
            {form.formState.errors.role && (
              <p className="mt-1 text-xs text-danger">{form.formState.errors.role.message}</p>
            )}
          </FormField>

          {/* Inline server error — shown even if toasts are broken */}
          {formError && (
            <Alert variant="danger" title="Could not create staff">
              {formError}
            </Alert>
          )}

          <Alert variant="info" title="Note">
            A temporary password will be generated and sent to the staff's email address.
          </Alert>

          <div className="flex justify-end gap-2 pt-4">
            <Button type="button" variant="ghost" onClick={closeAddModal}>
              Cancel
            </Button>
            <Button type="submit" variant="primary" loading={createMutation.isPending}>
              Create Staff
            </Button>
          </div>
        </form>
      </Modal>

      {/* Delete Confirm Modal */}
      <Modal
        open={!!deleteConfirmId}
        onClose={() => setDeleteConfirmId(null)}
        title="Permanently Delete Staff"
      >
        <Alert variant="danger" title="Warning">
          This action is irreversible. The staff member's login account and all associated data
          will be permanently deleted.
        </Alert>
        <div className="flex justify-end gap-2 pt-4">
          <Button variant="ghost" onClick={() => setDeleteConfirmId(null)}>
            Cancel
          </Button>
          <Button
            variant="danger"
            loading={deleteMutation.isPending}
            onClick={() => deleteMutation.mutate(deleteConfirmId as string)}
          >
            Delete Permanently
          </Button>
        </div>
      </Modal>
    </div>
  );
}