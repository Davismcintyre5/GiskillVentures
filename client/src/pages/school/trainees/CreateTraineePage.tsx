import { useNavigate, Link } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { createTrainee, enrollTrainee } from '@/api/school/trainees';
import { listCourses } from '@/api/school/courses';
import { QUERY_KEYS, ROUTES } from '@/utils/constants';
import { useToast } from '@/hooks/useToast';
import { errorMessage } from '@/utils/errorMessage';
import { useSchool } from '@/hooks/useSchool';
import { Card, Button, Input, FormField, Select, DatePicker, Alert } from '@/components/ui';

const traineeSchema = z.object({
  name: z.string().min(2, 'Name required'),
  email: z.string().email('Invalid email'),
  phone: z.string().min(9, 'Phone required'),
  idNumber: z.string().optional(),
  gender: z.enum(['male', 'female', 'other', '']).optional(),
  dateOfBirth: z.string().optional(),
  admissionDate: z.string().optional(),
  courseId: z.string().optional(),
});

type TraineeForm = z.infer<typeof traineeSchema>;

export default function CreateTraineePage() {
  const navigate = useNavigate();
  const { toast } = useToast();
  const qc = useQueryClient();
  const { school } = useSchool();

  const { data: coursesResponse, isLoading: loadingCourses } = useQuery({
    queryKey: QUERY_KEYS.COURSES,
    queryFn: () => listCourses(),
  });

  const courses = coursesResponse?.items || (Array.isArray(coursesResponse) ? coursesResponse : []);

  const form = useForm<TraineeForm>({ 
    resolver: zodResolver(traineeSchema),
    defaultValues: { gender: '' }
  });

  const createMutation = useMutation({
    mutationFn: async (values: TraineeForm) => {
      const newTrainee = await createTrainee(values);
      if (values.courseId) {
        await enrollTrainee(newTrainee._id, values.courseId);
      }
      return newTrainee;
    },
    onSuccess: () => {
      toast({ title: 'Trainee created', variant: 'success' });
      qc.invalidateQueries({ queryKey: QUERY_KEYS.STUDENTS });
      navigate(ROUTES.SCHOOL_TRAINEES);
    },
    onError: (err) => {
      toast({ title: 'Failed', message: errorMessage(err), variant: 'danger' });
    },
  });

  const onSubmit = form.handleSubmit((values) => createMutation.mutate(values));
  
  const prefix = (school?.admissionPrefix || 'GSV').toUpperCase().replace(/\/+$/, '');

  return (
    <div className="max-w-3xl space-y-6">
      <div>
        <Link to={ROUTES.SCHOOL_TRAINEES} className="text-sm text-text-muted hover:text-text mb-2 inline-block">
          ← Back to Trainees
        </Link>
        <h1 className="text-2xl font-bold text-text">Add Trainee</h1>
        <p className="mt-1 text-sm text-text-muted">Create a new trainee record.</p>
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
            <FormField label="Admission Number (Auto-generated)">
              <Input 
                disabled 
                value={`${prefix}/XXXX`} 
                className="bg-surface-muted cursor-not-allowed font-mono text-text-muted" 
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

          <FormField label="Enroll in Course (Optional)">
            <Select 
              placeholder={loadingCourses ? "Loading courses..." : "Select a course"}
              options={courses.map((c: any) => ({ value: c._id, label: c.title }))}
              {...form.register('courseId')} 
            />
          </FormField>

          {createMutation.isError && (
            <Alert variant="danger" title="Error">
              {errorMessage(createMutation.error)}
            </Alert>
          )}

          <div className="flex justify-end gap-2 pt-4">
            <Button type="button" variant="ghost" onClick={() => navigate(ROUTES.SCHOOL_TRAINEES)}>
              Cancel
            </Button>
            <Button type="submit" variant="primary" loading={createMutation.isPending}>
              Create Trainee
            </Button>
          </div>
        </form>
      </Card>
    </div>
  );
}