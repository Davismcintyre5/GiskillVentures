import { useEffect } from 'react';
import { useNavigate, useParams, Link } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { getTrainee, updateTrainee } from '@/api/school/trainees';
import { QUERY_KEYS, ROUTES } from '@/utils/constants';
import { useToast } from '@/hooks/useToast';
import { errorMessage } from '@/utils/errorMessage';
import { Card, Button, Input, FormField, Select, DatePicker, Alert, Spinner } from '@/components/ui';

const traineeSchema = z.object({
  name: z.string().min(2, 'Name required'),
  email: z.string().email('Invalid email'),
  phone: z.string().min(9, 'Phone required'),
  idNumber: z.string().optional(),
  gender: z.enum(['male', 'female', 'other', '']).optional(),
  dateOfBirth: z.string().optional(),
  admissionDate: z.string().optional(),
  isActive: z.boolean().optional(),
});

type TraineeForm = z.infer<typeof traineeSchema>;

export default function EditTraineePage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { toast } = useToast();
  const qc = useQueryClient();

  const { data: detail, isLoading } = useQuery({
    queryKey: ['trainee', id],
    queryFn: () => getTrainee(id as string),
    enabled: !!id,
  });

  const form = useForm<TraineeForm>({ resolver: zodResolver(traineeSchema) });

  useEffect(() => {
    if (detail?.trainee) {
      const t = detail.trainee;
      form.reset({
        name: t.name,
        email: t.email,
        phone: t.phone,
        idNumber: t.idNumber || '',
        gender: t.gender || '',
        dateOfBirth: t.dateOfBirth ? t.dateOfBirth.split('T')[0] : '',
        admissionDate: t.admissionDate ? t.admissionDate.split('T')[0] : '',
        isActive: t.isActive,
      });
    }
  }, [detail, form]);

  const updateMutation = useMutation({
    mutationFn: (values: TraineeForm) => updateTrainee(id as string, values),
    onSuccess: () => {
      toast({ title: 'Trainee updated', variant: 'success' });
      qc.invalidateQueries({ queryKey: QUERY_KEYS.STUDENTS });
      qc.invalidateQueries({ queryKey: ['trainee', id] });
      navigate(`/school/trainees/${id}`);
    },
    onError: (err) => toast({ title: 'Failed', message: errorMessage(err), variant: 'danger' }),
  });

  const onSubmit = form.handleSubmit((values) => updateMutation.mutate(values));

  if (isLoading) return <div className="p-12 flex justify-center"><Spinner size="lg" /></div>;
  if (!detail) return <div className="p-12 text-center text-text-muted">Trainee not found</div>;

  return (
    <div className="max-w-3xl space-y-6">
      <div>
        <Link to={`/school/trainees/${id}`} className="text-sm text-text-muted hover:text-text mb-2 inline-block">
          ← Back to Details
        </Link>
        <h1 className="text-2xl font-bold text-text">Edit Trainee</h1>
        <p className="mt-1 text-sm text-text-muted">Update the trainee's personal information.</p>
      </div>

      <Card className="p-6">
        <form onSubmit={onSubmit} className="space-y-6">
          <div className="grid gap-4 sm:grid-cols-2">
            <FormField label="Full Name" required>
              <Input {...form.register('name')} />
            </FormField>
            <FormField label="ID Number">
              <Input {...form.register('idNumber')} placeholder="National ID" />
            </FormField>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <FormField label="Email" required>
              <Input type="email" {...form.register('email')} />
            </FormField>
            <FormField label="Phone" required>
              <Input {...form.register('phone')} />
            </FormField>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <FormField label="Admission Number (Read-Only)">
              <Input 
                value={detail.trainee.admissionNumber} 
                disabled 
                className="bg-surface-muted cursor-not-allowed text-text-muted" 
              />
            </FormField>
            <FormField label="Gender">
              <Select 
                placeholder="-- Gender --"
                options={[
                  { value: 'male', label: 'Male' },
                  { value: 'female', label: 'Female' },
                  { value: 'other', label: 'Other' },
                ]} 
                {...form.register('gender')} 
              />
            </FormField>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <FormField label="Date of Birth">
              <DatePicker {...form.register('dateOfBirth')} />
            </FormField>
            <FormField label="Date of Enrollment">
              <DatePicker {...form.register('admissionDate')} />
            </FormField>
          </div>

          <div className="flex items-center gap-2">
            <input 
              type="checkbox" 
              id="isActive" 
              {...form.register('isActive')} 
              className="rounded border-border text-primary focus:ring-primary" 
            />
            <label htmlFor="isActive" className="text-sm font-medium text-text">
              Active Status (Uncheck to deactivate)
            </label>
          </div>

          {updateMutation.isError && (
            <Alert variant="danger" title="Error">
              {errorMessage(updateMutation.error)}
            </Alert>
          )}

          <div className="flex justify-end gap-2 pt-4">
            <Button type="button" variant="ghost" onClick={() => navigate(`/school/trainees/${id}`)}>
              Cancel
            </Button>
            <Button type="submit" variant="primary" loading={updateMutation.isPending}>
              Save Changes
            </Button>
          </div>
        </form>
      </Card>
    </div>
  );
}