import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useQuery, useMutation } from '@tanstack/react-query';
import { downloadCourseDocument, fetchCourses, type CourseDocumentType } from '@/api/public/courses';
import { submitApplication } from '@/api/public/apply';
import { FormField, Input, Textarea, Select, Button, Alert } from '@/components/ui';
import { useToast } from '@/hooks/useToast';
import { errorMessage } from '@/utils/errorMessage';
import { QUERY_KEYS } from '@/utils/constants';
import { downloadBlob } from '@/utils/download';

const schema = z.object({
  name: z.string().min(2, 'Name is required'),
  email: z.string().email('Invalid email'),
  phone: z.string().min(9, 'Phone is required'),
  courseId: z.string().min(1, 'Please select a course'), // Made required
  message: z.string().optional(),
});

type FormValues = z.infer<typeof schema>;

export default function ApplyPage() {
  const { toast } = useToast();
  const form = useForm<FormValues>({ resolver: zodResolver(schema) });

  const { data: courses } = useQuery({
    queryKey: QUERY_KEYS.COURSES,
    queryFn: fetchCourses,
    staleTime: 5 * 60_000,
  });

  const mutation = useMutation({
    mutationFn: submitApplication,
    onSuccess: () => {
      toast({ title: 'Application received', message: 'We will be in touch soon.', variant: 'success' });
      form.reset();
    },
    onError: (err) => {
      toast({ title: 'Application failed', message: errorMessage(err), variant: 'danger' });
    },
  });

  const documentMutation = useMutation({
    mutationFn: (type: CourseDocumentType) => downloadCourseDocument(type),
    onSuccess: (blob, type) => {
      downloadBlob(blob, type === 'brochure' ? 'course-brochure.pdf' : 'course-fee-structure.pdf');
      toast({ title: 'Download started', message: 'Your course document is ready.', variant: 'success' });
    },
    onError: (err) => {
      toast({ title: 'Download failed', message: errorMessage(err, 'Unable to generate the course document.'), variant: 'danger' });
    },
  });

  const onSubmit = form.handleSubmit((values) => {
    mutation.mutate({
      ...values,
      courseName: courses?.find((c) => c._id === values.courseId)?.title,
    });
  });

  return (
    <section className="bg-surface py-12 sm:py-16">
      <div className="mx-auto max-w-2xl px-4 sm:px-6 lg:px-8">
        <h1 className="mb-3 text-3xl font-bold tracking-tight text-text">Apply</h1>
        <p className="mb-8 text-base text-text-muted">
          Tell us a bit about yourself. We'll review and respond within a few days.
        </p>

        <div className="mb-8 rounded-lg border border-border bg-surface-muted p-5">
          <h2 className="text-lg font-semibold text-text">Course information</h2>
          <p className="mt-1 text-sm text-text-muted">
            Download the latest course brochure or fee structure.
          </p>
          <div className="mt-4 flex flex-col gap-3 sm:flex-row">
            <Button
              type="button"
              variant="outline"
              loading={documentMutation.isPending && documentMutation.variables === 'brochure'}
              disabled={documentMutation.isPending}
              onClick={() => documentMutation.mutate('brochure')}
            >
              Download course brochure
            </Button>
            <Button
              type="button"
              variant="outline"
              loading={documentMutation.isPending && documentMutation.variables === 'fees'}
              disabled={documentMutation.isPending}
              onClick={() => documentMutation.mutate('fees')}
            >
              Download fee structure
            </Button>
          </div>
        </div>

        {documentMutation.isError && (
          <Alert variant="danger" title="Document download failed" className="mb-6">
            {errorMessage(documentMutation.error, 'Unable to generate the course document. Please try again.')}
          </Alert>
        )}

        {mutation.isError && (
          <Alert variant="danger" title="Submission failed" className="mb-6">
            {errorMessage(mutation.error)}
          </Alert>
        )}

        {mutation.isSuccess && (
          <Alert variant="success" title="Application received" className="mb-6">
            Thank you. We'll be in touch soon.
          </Alert>
        )}

        <form onSubmit={onSubmit} className="space-y-4">
          <FormField label="Full name" htmlFor="name" error={form.formState.errors.name?.message} required>
            <Input id="name" {...form.register('name')} invalid={!!form.formState.errors.name} />
          </FormField>

          <FormField label="Email" htmlFor="email" error={form.formState.errors.email?.message} required>
            <Input id="email" type="email" {...form.register('email')} invalid={!!form.formState.errors.email} />
          </FormField>

          <FormField label="Phone" htmlFor="phone" error={form.formState.errors.phone?.message} required>
            <Input id="phone" type="tel" {...form.register('phone')} invalid={!!form.formState.errors.phone} />
          </FormField>

          <FormField label="Course of interest" htmlFor="courseId" error={form.formState.errors.courseId?.message} required>
            <Select
              id="courseId"
              placeholder="Select a course"
              options={(courses || []).map((c) => ({ value: c._id, label: c.title }))}
              {...form.register('courseId')}
              invalid={!!form.formState.errors.courseId}
            />
          </FormField>

          <FormField label="Message" htmlFor="message">
            <Textarea id="message" rows={4} {...form.register('message')} />
          </FormField>

          <Button type="submit" variant="accent" size="lg" loading={mutation.isPending}>
            Submit application
          </Button>
        </form>
      </div>
    </section>
  );
}