import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { createCourse, listCourses, updateCourse, type CoursePayload, type ManagedCourse } from '@/api/school/courses';
import { Alert, Badge, Button, Card, EmptyState, FormField, Input, Modal, Select, Spinner, Switch, Textarea } from '@/components/ui';
import { useToast } from '@/hooks/useToast';
import { errorMessage } from '@/utils/errorMessage';
import { QUERY_KEYS } from '@/utils/constants';
import { fromCents, toCents } from '@/utils/formatMoney';

type CourseFormValues = {
  title: string;
  description: string;
  shortDescription: string;
  durationWeeks: string;
  fee: string;
  feeUsd: string;
  installmentPlan: string;
  clientRate: string;
  clientRateUsd: string;
  specialistSharePercent: string;
  category: string;
  level: ManagedCourse['level'];
  curriculum: ManagedCourse['curriculum'];
  intakeMonths: string;
  isPublished: boolean;
};

const emptyForm = (): CourseFormValues => ({
  title: '',
  description: '',
  shortDescription: '',
  durationWeeks: '',
  fee: '',
  feeUsd: '',
  installmentPlan: '',
  clientRate: '',
  clientRateUsd: '',
  specialistSharePercent: '50',
  category: '',
  level: '',
  curriculum: 'none',
  intakeMonths: '',
  isPublished: false,
});

const courseToForm = (course: ManagedCourse): CourseFormValues => ({
  title: course.title,
  description: course.description || '',
  shortDescription: course.shortDescription || '',
  durationWeeks: course.durationWeeks ? String(course.durationWeeks) : '',
  fee: String(fromCents(course.feeCents || 0)),
  feeUsd: String(fromCents(course.feeUsdCents || 0)),
  installmentPlan: course.installmentPlan || '',
  clientRate: String(fromCents(course.clientRateCents || 0)),
  clientRateUsd: String(fromCents(course.clientRateUsdCents || 0)),
  specialistSharePercent: String(course.specialistSharePercent ?? 50),
  category: course.category || '',
  level: course.level || '',
  curriculum: course.curriculum || 'none',
  intakeMonths: (course.intakeMonths || []).join(', '),
  isPublished: course.isPublished,
});

const formToPayload = (form: CourseFormValues): Partial<CoursePayload> & Pick<CoursePayload, 'title'> => ({
  title: form.title.trim(),
  description: form.description,
  shortDescription: form.shortDescription,
  durationWeeks: Number(form.durationWeeks) || 0,
  feeCents: toCents(form.fee),
  feeUsdCents: toCents(form.feeUsd),
  installmentPlan: form.installmentPlan,
  clientRateCents: toCents(form.clientRate),
  clientRateUsdCents: toCents(form.clientRateUsd),
  specialistSharePercent: Number(form.specialistSharePercent) || 0,
  category: form.category,
  level: form.level,
  curriculum: form.curriculum,
  intakeMonths: form.intakeMonths.split(',').map((month) => month.trim()).filter(Boolean),
  isPublished: form.isPublished,
});

export default function CoursesManagementPage() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [editingCourse, setEditingCourse] = useState<ManagedCourse | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [form, setForm] = useState<CourseFormValues>(emptyForm);
  const [formError, setFormError] = useState<string | null>(null);

  const { data: courses, isLoading, isError, error } = useQuery({
    queryKey: QUERY_KEYS.COURSES,
    queryFn: () => listCourses({ limit: 100 }),
  });

  const closeModal = () => {
    setIsModalOpen(false);
    setEditingCourse(null);
    setForm(emptyForm());
    setFormError(null);
  };

  const onSuccess = (message: string) => {
    toast({ title: message, variant: 'success' });
    void queryClient.invalidateQueries({ queryKey: QUERY_KEYS.COURSES });
    closeModal();
  };

  const createMutation = useMutation({
    mutationFn: createCourse,
    onSuccess: () => onSuccess('Course created'),
    onError: (err) => setFormError(errorMessage(err)),
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: Partial<CoursePayload> }) => updateCourse(id, payload),
    onSuccess: () => onSuccess('Course updated'),
    onError: (err) => setFormError(errorMessage(err)),
  });

  const openCreateModal = () => {
    setEditingCourse(null);
    setForm(emptyForm());
    setFormError(null);
    setIsModalOpen(true);
  };

  const openEditModal = (course: ManagedCourse) => {
    setEditingCourse(course);
    setForm(courseToForm(course));
    setFormError(null);
    setIsModalOpen(true);
  };

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setFormError(null);
    const payload = formToPayload(form);
    if (editingCourse) {
      updateMutation.mutate({ id: editingCourse._id, payload });
    } else {
      createMutation.mutate(payload);
    }
  };

  const isSaving = createMutation.isPending || updateMutation.isPending;

  if (isLoading) {
    return <div className="flex justify-center p-12"><Spinner size="lg" /></div>;
  }

  if (isError) {
    return (
      <div className="mx-auto max-w-xl py-20">
        <Alert variant="danger" title="Courses Error">
          {error instanceof Error ? error.message : 'Failed to load courses.'}
        </Alert>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-text">Courses & Pricing</h1>
          <p className="mt-1 text-sm text-text-muted">Manage course details, tuition, installments, and client service rates.</p>
        </div>
        <Button onClick={openCreateModal}>Add Course</Button>
      </div>

      <Card className="overflow-hidden p-0">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-surface-muted">
              <tr>
                <th className="px-5 py-3 font-medium text-text-muted">Course</th>
                <th className="px-5 py-3 font-medium text-text-muted">Duration</th>
                <th className="px-5 py-3 font-medium text-text-muted">Local fee</th>
                <th className="px-5 py-3 font-medium text-text-muted">Online fee</th>
                <th className="px-5 py-3 font-medium text-text-muted">Status</th>
                <th className="px-5 py-3 text-right font-medium text-text-muted">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {courses?.map((course) => (
                <tr key={course._id} className="hover:bg-surface-muted">
                  <td className="px-5 py-3">
                    <p className="font-medium text-text">{course.title}</p>
                    <p className="text-xs text-text-muted">{course.category || course.slug}</p>
                  </td>
                  <td className="px-5 py-3 text-text-muted">{course.durationWeeks || '—'} weeks</td>
                  <td className="px-5 py-3 text-text">KES {fromCents(course.feeCents).toLocaleString()}</td>
                  <td className="px-5 py-3 text-text">USD {fromCents(course.feeUsdCents).toLocaleString()}</td>
                  <td className="px-5 py-3">
                    <Badge variant={course.isPublished ? 'success' : 'default'}>
                      {course.isPublished ? 'Published' : 'Draft'}
                    </Badge>
                  </td>
                  <td className="px-5 py-3 text-right">
                    <Button variant="outline" size="sm" onClick={() => openEditModal(course)}>Edit</Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {(!courses || courses.length === 0) && (
          <EmptyState title="No courses yet" description="Add a course to publish it on the website." />
        )}
      </Card>

      <Modal
        open={isModalOpen}
        onClose={() => {
          if (!isSaving) closeModal();
        }}
        title={editingCourse ? 'Edit Course & Pricing' : 'Add Course'}
        size="lg"
        footer={
          <>
            <Button variant="ghost" onClick={closeModal} disabled={isSaving}>Cancel</Button>
            <Button type="submit" form="course-form" loading={isSaving}>
              {editingCourse ? 'Save Changes' : 'Create Course'}
            </Button>
          </>
        }
      >
        <form id="course-form" onSubmit={handleSubmit} className="space-y-4">
          {formError && <Alert variant="danger" title="Could not save course">{formError}</Alert>}
          <FormField label="Course Name" required>
            <Input required value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
          </FormField>
          <div className="grid gap-4 sm:grid-cols-2">
            <FormField label="Category">
              <Input value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} />
            </FormField>
            <FormField label="Duration (weeks)">
              <Input type="number" min="0" value={form.durationWeeks} onChange={(e) => setForm({ ...form, durationWeeks: e.target.value })} />
            </FormField>
            <FormField label="Level">
              <Select value={form.level} onChange={(e) => setForm({ ...form, level: e.target.value as CourseFormValues['level'] })} options={[
                { value: '', label: 'Not specified' },
                { value: 'beginner', label: 'Beginner' },
                { value: 'intermediate', label: 'Intermediate' },
                { value: 'advanced', label: 'Advanced' },
              ]} />
            </FormField>
            <FormField label="Curriculum">
              <Select value={form.curriculum} onChange={(e) => setForm({ ...form, curriculum: e.target.value as CourseFormValues['curriculum'] })} options={[
                { value: 'none', label: 'None' },
                { value: 'IGCSE', label: 'IGCSE' },
                { value: 'IB', label: 'IB' },
                { value: 'A-Level', label: 'A-Level' },
                { value: 'Edexcel', label: 'Edexcel' },
              ]} />
            </FormField>
          </div>
          <FormField label="Short Description">
            <Textarea value={form.shortDescription} onChange={(e) => setForm({ ...form, shortDescription: e.target.value })} />
          </FormField>
          <FormField label="Full Description">
            <Textarea value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
          </FormField>

          <h3 className="border-t border-border pt-4 font-semibold text-text">Trainee Tuition</h3>
          <div className="grid gap-4 sm:grid-cols-2">
            <FormField label="Local Fee (KES)">
              <Input type="number" min="0" step="0.01" value={form.fee} onChange={(e) => setForm({ ...form, fee: e.target.value })} />
            </FormField>
            <FormField label="Online Fee (USD)">
              <Input type="number" min="0" step="0.01" value={form.feeUsd} onChange={(e) => setForm({ ...form, feeUsd: e.target.value })} />
            </FormField>
          </div>
          <FormField label="Installment Plan">
            <Textarea value={form.installmentPlan} onChange={(e) => setForm({ ...form, installmentPlan: e.target.value })} placeholder="KES 3,000 deposit + KES 2,000 (Week 2)" />
          </FormField>

          <h3 className="border-t border-border pt-4 font-semibold text-text">Client Service Rate & Revenue Split</h3>
          <div className="grid gap-4 sm:grid-cols-3">
            <FormField label="Service Rate (KES)">
              <Input type="number" min="0" step="0.01" value={form.clientRate} onChange={(e) => setForm({ ...form, clientRate: e.target.value })} />
            </FormField>
            <FormField label="Online Service Rate (USD)">
              <Input type="number" min="0" step="0.01" value={form.clientRateUsd} onChange={(e) => setForm({ ...form, clientRateUsd: e.target.value })} />
            </FormField>
            <FormField label="Specialist Share (%)">
              <Input type="number" min="0" max="100" step="1" value={form.specialistSharePercent} onChange={(e) => setForm({ ...form, specialistSharePercent: e.target.value })} />
            </FormField>
          </div>
          <FormField label="Intake Months (comma separated)">
            <Input value={form.intakeMonths} onChange={(e) => setForm({ ...form, intakeMonths: e.target.value })} placeholder="January, March, September" />
          </FormField>
          <div className="flex items-center justify-between border-t border-border pt-4">
            <div>
              <p className="font-medium text-text">Publish on website</p>
              <p className="text-sm text-text-muted">Published courses are visible in the public course catalog.</p>
            </div>
            <Switch checked={form.isPublished} onCheckedChange={(checked) => setForm({ ...form, isPublished: checked })} />
          </div>
        </form>
      </Modal>
    </div>
  );
}
