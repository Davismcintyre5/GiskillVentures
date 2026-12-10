import { useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import {
  listAssessments,
  recordAssessment,
  type AssessmentRecord,
  type RecordAssessmentPayload,
} from '@/api/school/assessments';
import { listTrainees } from '@/api/school/trainees';
import { listCourses } from '@/api/school/courses';
import type { Trainee } from '@/types/school';
import { QUERY_KEYS } from '@/utils/constants';
import { useToast } from '@/hooks/useToast';
import { errorMessage } from '@/utils/errorMessage';
import { Card, Button, Input, FormField, Select, Badge, Modal, Spinner, EmptyState, Alert, Textarea } from '@/components/ui';

const assessmentSchema = z.object({
  traineeId: z.string().min(1, 'Select a trainee'),
  courseId: z.string().min(1, 'Select a course'),
  type: z.enum(['practical', 'theory', '']).superRefine((type, ctx) => {
    if (!type) ctx.addIssue({ code: 'custom', message: 'Select an assessment type' });
  }),
  title: z.string().trim().min(2, 'Enter an assessment title'),
  score: z.string().trim().min(1, 'Enter a score').refine((value) => Number.isFinite(Number(value)) && Number(value) >= 0, 'Enter a valid score'),
  maxScore: z.string().trim().min(1, 'Enter the maximum score').refine((value) => Number.isFinite(Number(value)) && Number(value) > 0, 'Maximum score must be greater than zero'),
  feedback: z.string().optional(),
}).superRefine((values, ctx) => {
  if (Number(values.score) > Number(values.maxScore)) {
    ctx.addIssue({ code: 'custom', path: ['score'], message: 'Score cannot exceed the maximum score' });
  }
});

type AssessmentForm = z.infer<typeof assessmentSchema>;

const DEFAULT_VALUES: AssessmentForm = {
  traineeId: '',
  courseId: '',
  type: '',
  title: '',
  score: '',
  maxScore: '100',
  feedback: '',
};

export default function AssessmentsPage() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [search, setSearch] = useState('');
  const form = useForm<AssessmentForm>({
    resolver: zodResolver(assessmentSchema),
    defaultValues: DEFAULT_VALUES,
  });

  const {
    data: assessments,
    isLoading: isLoadingAssessments,
    isError: isAssessmentsError,
    error: assessmentsError,
  } = useQuery({
    queryKey: QUERY_KEYS.ASSESSMENTS,
    queryFn: () => listAssessments(),
  });
  const {
    data: traineesData,
    isLoading: isLoadingTrainees,
    isError: isTraineesError,
    error: traineesError,
  } = useQuery({
    queryKey: [...QUERY_KEYS.STUDENTS, 'assessment-options'],
    queryFn: () => listTrainees({ limit: 100 }),
  });
  const {
    data: coursesData,
    isLoading: isLoadingCourses,
    isError: isCoursesError,
    error: coursesError,
  } = useQuery({
    queryKey: QUERY_KEYS.COURSES,
    queryFn: () => listCourses(),
  });

  const trainees: Trainee[] = traineesData?.items || [];
  const courses = coursesData?.items || [];
  const recordMutation = useMutation({
    mutationFn: (payload: RecordAssessmentPayload) => recordAssessment(payload),
    onSuccess: () => {
      toast({ title: 'Assessment recorded', variant: 'success' });
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.ASSESSMENTS });
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.STUDENTS });
      setIsModalOpen(false);
      form.reset(DEFAULT_VALUES);
    },
    onError: (error) => toast({ title: 'Could not record assessment', message: errorMessage(error), variant: 'danger' }),
  });

  const filteredAssessments = useMemo(() => {
    const records = assessments || [];
    if (!search.trim()) return records;
    const term = search.trim().toLowerCase();
    return records.filter((assessment: AssessmentRecord) =>
      (assessment.title || '').toLowerCase().includes(term) ||
      (assessment.trainee?.name || '').toLowerCase().includes(term) ||
      (assessment.trainee?.admissionNumber || '').toLowerCase().includes(term) ||
      (assessment.course?.title || '').toLowerCase().includes(term)
    );
  }, [assessments, search]);

  const onSubmit = form.handleSubmit((values) => {
    if (values.type !== 'practical' && values.type !== 'theory') {
      toast({ title: 'Select an assessment type', variant: 'danger' });
      return;
    }

    recordMutation.mutate({
      traineeId: values.traineeId,
      courseId: values.courseId,
      type: values.type,
      title: values.title.trim(),
      score: Number(values.score),
      maxScore: Number(values.maxScore),
      feedback: values.feedback?.trim() || '',
    });
  });
  const pageError = assessmentsError || traineesError || coursesError;

  if (isLoadingAssessments) return <div className="p-12 flex justify-center"><Spinner size="lg" /></div>;
  if (isAssessmentsError) return <div className="p-12"><Alert variant="danger" title="Assessments Error">{errorMessage(pageError)}</Alert></div>;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-text">Assessments</h1>
          <p className="mt-1 text-sm text-text-muted">Record results and review trainee progress.</p>
        </div>
        <Button variant="primary" onClick={() => setIsModalOpen(true)}>Record Assessment</Button>
      </div>

      {(isTraineesError || isCoursesError) && (
        <Alert variant="danger" title="Could not load assessment options">{errorMessage(pageError)}</Alert>
      )}

      <Card className="overflow-hidden">
        <div className="border-b border-border p-5">
          <Input
            placeholder="Search by trainee, course, or assessment..."
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            className="max-w-sm"
          />
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[850px] text-left text-sm">
            <thead className="bg-surface-muted">
              <tr>
                <th className="px-5 py-3 font-medium text-text-muted">Date</th>
                <th className="px-5 py-3 font-medium text-text-muted">Trainee</th>
                <th className="px-5 py-3 font-medium text-text-muted">Course</th>
                <th className="px-5 py-3 font-medium text-text-muted">Assessment</th>
                <th className="px-5 py-3 font-medium text-text-muted">Score</th>
                <th className="px-5 py-3 font-medium text-text-muted">Result</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {filteredAssessments.map((assessment: AssessmentRecord) => (
                <tr key={assessment._id} className="hover:bg-surface-muted">
                  <td className="whitespace-nowrap px-5 py-3 text-text-muted">
                    {new Date(assessment.assessedAt || assessment.createdAt).toLocaleDateString()}
                  </td>
                  <td className="px-5 py-3">
                    <p className="font-medium text-text">{assessment.trainee?.name || 'Unknown'}</p>
                    <p className="text-xs text-text-muted">{assessment.trainee?.admissionNumber || '—'}</p>
                  </td>
                  <td className="px-5 py-3 text-text-muted">{assessment.course?.title || '—'}</td>
                  <td className="px-5 py-3">
                    <p className="font-medium text-text">{assessment.title}</p>
                    <p className="text-xs capitalize text-text-muted">{assessment.type}</p>
                  </td>
                  <td className="px-5 py-3 font-mono text-text">
                    {assessment.score ?? '—'} / {assessment.maxScore}
                  </td>
                  <td className="px-5 py-3">
                    <Badge variant={assessment.passed ? 'success' : 'danger'}>
                      {assessment.passed ? 'Passed' : 'Not passed'}
                    </Badge>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {filteredAssessments.length === 0 && (
          <EmptyState
            title={search ? 'No matching assessments' : 'No assessments recorded'}
            description={search ? undefined : 'Record an assessment to see trainee results here.'}
          />
        )}
      </Card>

      <Modal
        open={isModalOpen}
        onClose={() => !recordMutation.isPending && setIsModalOpen(false)}
        title="Record Assessment"
      >
        <form onSubmit={onSubmit} className="space-y-4">
          <FormField label="Trainee" required error={form.formState.errors.traineeId?.message}>
            <Select
              placeholder={isLoadingTrainees ? 'Loading trainees...' : '-- Select trainee --'}
              options={trainees.map((trainee) => ({
                value: trainee._id,
                label: `${trainee.name} (${trainee.admissionNumber})`,
              }))}
              {...form.register('traineeId')}
            />
          </FormField>
          <FormField label="Course" required error={form.formState.errors.courseId?.message}>
            <Select
              placeholder={isLoadingCourses ? 'Loading courses...' : '-- Select course --'}
              options={(courses || []).map((course) => ({ value: course._id, label: course.title }))}
              {...form.register('courseId')}
            />
          </FormField>
          <FormField label="Assessment type" required error={form.formState.errors.type?.message}>
            <Select
              placeholder="-- Select assessment type --"
              options={[
                { value: 'practical', label: 'Practical' },
                { value: 'theory', label: 'Theory' },
              ]}
              {...form.register('type')}
            />
          </FormField>
          <FormField label="Title" required error={form.formState.errors.title?.message}>
            <Input {...form.register('title')} placeholder="e.g. Final practical" />
          </FormField>
          <div className="grid gap-4 sm:grid-cols-2">
            <FormField label="Score" required error={form.formState.errors.score?.message}>
              <Input type="number" min="0" step="any" {...form.register('score')} />
            </FormField>
            <FormField label="Maximum score" required error={form.formState.errors.maxScore?.message}>
              <Input type="number" min="0.01" step="any" {...form.register('maxScore')} />
            </FormField>
          </div>
          <FormField label="Feedback">
            <Textarea rows={3} {...form.register('feedback')} />
          </FormField>
          <p className="text-xs text-text-muted">
            A score of 50% or higher marks the trainee’s enrollment as completed.
          </p>
          <div className="flex justify-end gap-2 border-t border-border pt-4">
            <Button type="button" variant="ghost" onClick={() => setIsModalOpen(false)}>Cancel</Button>
            <Button type="submit" variant="primary" loading={recordMutation.isPending}>Save Assessment</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
