import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { listCourses, createCourse, updateCourse } from '@/api/school/courses';
import { QUERY_KEYS } from '@/utils/constants';
import { useToast } from '@/hooks/useToast';
import { errorMessage } from '@/utils/errorMessage';
import { formatMoney, toCents, fromCents } from '@/utils/formatMoney';
import { Card, Button, Input, FormField, Select, Badge, Modal, Spinner, EmptyState, Alert } from '@/components/ui';

const courseSchema = z.object({
  title: z.string().min(3, 'Title required'),
  shortDescription: z.string().min(5, 'Short description required'),
  feeKes: z.string().min(1, 'Fee required'),
  depositKes: z.string().min(1, 'Deposit required'),
  durationWeeks: z.string().min(1, 'Duration required'),
  category: z.string().min(2, 'Category required'),
  level: z.enum(['beginner', 'intermediate', 'advanced', '']),
  installmentPlan: z.string().optional(),
  isPublished: z.boolean().optional(),
});

type CourseForm = z.infer<typeof courseSchema>;

export default function CoursesManagementPage() {
  const { toast } = useToast();
  const qc = useQueryClient();
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingCourse, setEditingCourse] = useState<any>(null);
  const [formError, setFormError] = useState<string | null>(null);

  const { data, isLoading } = useQuery({
    queryKey: QUERY_KEYS.COURSES,
    queryFn: () => listCourses(),
  });

  const courses = data?.items || [];

  const form = useForm<CourseForm>({ 
    resolver: zodResolver(courseSchema),
    defaultValues: { level: 'beginner', isPublished: false }
  });

  const openModal = (course: any = null) => {
    setEditingCourse(course);
    setFormError(null);
    if (course) {
      form.reset({
        title: course.title,
        shortDescription: course.shortDescription,
        feeKes: fromCents(course.feeCents).toString(),
        depositKes: fromCents(course.depositCents || 0).toString(),
        durationWeeks: course.durationWeeks.toString(),
        category: course.category,
        level: course.level,
        installmentPlan: course.installmentPlan || '',
        isPublished: course.isPublished,
      });
    } else {
      form.reset({
        title: '',
        shortDescription: '',
        feeKes: '',
        depositKes: '',
        durationWeeks: '',
        category: '',
        level: 'beginner',
        installmentPlan: '',
        isPublished: false,
      });
    }
    setIsModalOpen(true);
  };

  const togglePublishMutation = useMutation({
    mutationFn: ({ id, isPublished }: { id: string; isPublished: boolean }) => 
      updateCourse(id, { isPublished }),
    onSuccess: () => {
      toast({ title: 'Status updated', variant: 'success' });
      qc.invalidateQueries({ queryKey: QUERY_KEYS.COURSES });
    },
    onError: (err) => toast({ title: 'Failed', message: errorMessage(err), variant: 'danger' }),
  });

  const saveMutation = useMutation({
    mutationFn: async (values: CourseForm) => {
      const payload = {
        title: values.title,
        shortDescription: values.shortDescription,
        feeCents: toCents(values.feeKes),
        depositCents: toCents(values.depositKes),
        durationWeeks: Number(values.durationWeeks),
        category: values.category,
        level: values.level,
        installmentPlan: values.installmentPlan,
        isPublished: values.isPublished,
      };
      
      if (editingCourse) {
        return updateCourse(editingCourse._id, payload);
      }
      return createCourse(payload);
    },
    onSuccess: () => {
      toast({ title: editingCourse ? 'Course updated' : 'Course created', variant: 'success' });
      qc.invalidateQueries({ queryKey: QUERY_KEYS.COURSES });
      setIsModalOpen(false);
    },
    onError: (err) => setFormError(errorMessage(err)),
  });

  const onSubmit = form.handleSubmit((values) => saveMutation.mutate(values));

  if (isLoading) return <div className="p-12 flex justify-center"><Spinner size="lg" /></div>;

  return (
    <div className="space-y-6 max-w-full overflow-hidden">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-text">Courses</h1>
          <p className="mt-1 text-sm text-text-muted">Manage training tracks and curriculum.</p>
        </div>
        <Button variant="primary" onClick={() => openModal()} className="w-full sm:w-auto">
          Create Course
        </Button>
      </div>

      <Card className="overflow-hidden">
        <div className="w-full overflow-x-auto">
          <table className="w-full min-w-[800px] text-left text-sm">
            <thead className="bg-surface-muted">
              <tr>
                <th className="px-5 py-3 font-medium text-text-muted">Course</th>
                <th className="px-5 py-3 font-medium text-text-muted">Duration</th>
                <th className="px-5 py-3 font-medium text-text-muted">Total Fee</th>
                <th className="px-5 py-3 font-medium text-text-muted">Deposit</th>
                <th className="px-5 py-3 font-medium text-text-muted">Status</th>
                <th className="px-5 py-3 font-medium text-text-muted text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {courses.map((course: any) => (
                <tr key={course._id} className="hover:bg-surface-muted">
                  <td className="px-5 py-3">
                    <p className="font-medium text-text">{course.title}</p>
                    <p className="text-xs text-text-muted">{course.category}</p>
                  </td>
                  <td className="px-5 py-3 text-text-muted">{course.durationWeeks} weeks</td>
                  <td className="px-5 py-3 font-medium text-text">{formatMoney(course.feeCents)}</td>
                  <td className="px-5 py-3 font-medium text-accent">{formatMoney(course.depositCents || 0)}</td>
                  <td className="px-5 py-3">
                    <button
                      onClick={() => togglePublishMutation.mutate({ id: course._id, isPublished: !course.isPublished })}
                      disabled={togglePublishMutation.isPending && togglePublishMutation.variables?.id === course._id}
                      className="focus:outline-none"
                    >
                      <Badge variant={course.isPublished ? 'success' : 'default'} className="cursor-pointer hover:opacity-80">
                        {course.isPublished ? 'Published' : 'Draft'}
                      </Badge>
                    </button>
                  </td>
                  <td className="px-5 py-3 text-right">
                    <Button variant="outline" size="sm" onClick={() => openModal(course)}>Edit</Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {courses.length === 0 && <EmptyState title="No courses found" description="Create your first course to get started." />}
      </Card>

      <Modal open={isModalOpen} onClose={() => setIsModalOpen(false)} title={editingCourse ? 'Edit Course' : 'Create Course'}>
        <form onSubmit={onSubmit} className="space-y-4">
          <FormField label="Course Title" required error={form.formState.errors.title?.message}>
            <Input {...form.register('title')} />
          </FormField>
          <FormField label="Short Description" required error={form.formState.errors.shortDescription?.message}>
            <Input {...form.register('shortDescription')} />
          </FormField>
          
          <div className="grid gap-4 sm:grid-cols-2">
            <FormField label="Total Fee (KES)" required error={form.formState.errors.feeKes?.message}>
              <Input type="number" step="0.01" {...form.register('feeKes')} />
            </FormField>
            <FormField label="Deposit Required (KES)" required error={form.formState.errors.depositKes?.message}>
              <Input type="number" step="0.01" {...form.register('depositKes')} />
            </FormField>
          </div>

          <FormField label="Installment Plan (Text)">
            <Input {...form.register('installmentPlan')} placeholder="e.g. KES 5,000 deposit + KES 3,500 (Wk 4)" />
          </FormField>

          <div className="grid gap-4 sm:grid-cols-2">
            <FormField label="Duration (Weeks)" required error={form.formState.errors.durationWeeks?.message}>
              <Input type="number" {...form.register('durationWeeks')} />
            </FormField>
            <FormField label="Level" required>
              <Select 
                options={[
                  { value: 'beginner', label: 'Beginner' },
                  { value: 'intermediate', label: 'Intermediate' },
                  { value: 'advanced', label: 'Advanced' },
                ]} 
                {...form.register('level')} 
              />
            </FormField>
          </div>
          
          <FormField label="Category" required error={form.formState.errors.category?.message}>
            <Input {...form.register('category')} placeholder="e.g. Networking, Web Dev" />
          </FormField>

          <div className="flex items-center gap-2 pt-2">
            <input 
              type="checkbox" 
              id="isPublished" 
              {...form.register('isPublished')} 
              className="rounded border-border text-primary focus:ring-primary" 
            />
            <label htmlFor="isPublished" className="text-sm font-medium text-text">
              Published (Visible on public website)
            </label>
          </div>

          {formError && <Alert variant="danger">{formError}</Alert>}

          <div className="flex justify-end gap-2 pt-4 border-t border-border">
            <Button type="button" variant="ghost" onClick={() => setIsModalOpen(false)}>Cancel</Button>
            <Button type="submit" variant="primary" loading={saveMutation.isPending}>
              {editingCourse ? 'Save Changes' : 'Create Course'}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}