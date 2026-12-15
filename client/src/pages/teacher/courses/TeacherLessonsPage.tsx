import { useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { listLessons, createLesson, updateLesson } from '@/api/teacher/lessons';
import { ROUTES } from '@/utils/constants';
import { useToast } from '@/hooks/useToast';
import { errorMessage } from '@/utils/errorMessage';
import { Card, Button, Input, FormField, Modal, Spinner, EmptyState, Alert, Badge, Select, Textarea } from '@/components/ui';

const lessonSchema = z.object({
  title: z.string().min(3, 'Title required'),
  type: z.enum(['text', 'video', 'pdf', 'link']),
  content: z.string().optional(),
  videoUrl: z.string().optional(),
  pdfUrl: z.string().optional(),
  externalLink: z.string().optional(),
});

type LessonForm = z.infer<typeof lessonSchema>;

export default function TeacherLessonsPage() {
  const { courseId, moduleId } = useParams<{ courseId: string; moduleId: string }>();
  const { toast } = useToast();
  const qc = useQueryClient();
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingLesson, setEditingLesson] = useState<any>(null);
  const [formError, setFormError] = useState<string | null>(null);

  const { data: lessons, isLoading } = useQuery({
    queryKey: ['teacher-lessons', moduleId],
    queryFn: () => listLessons(moduleId as string),
    enabled: !!moduleId,
  });

  const form = useForm<LessonForm>({
    resolver: zodResolver(lessonSchema),
    defaultValues: { type: 'text' }
  });

  const openModal = (lesson: any = null) => {
    setEditingLesson(lesson);
    setFormError(null);
    form.reset({
      title: lesson?.title || '',
      type: lesson?.type || 'text',
      content: lesson?.content || '',
      videoUrl: lesson?.videoUrl || '',
      pdfUrl: lesson?.pdfUrl || '',
      externalLink: lesson?.externalLink || '',
    });
    setIsModalOpen(true);
  };

  const saveMutation = useMutation({
    mutationFn: async (values: LessonForm) => {
      if (editingLesson) {
        return updateLesson(editingLesson._id, values);
      }
      return createLesson(moduleId as string, values);
    },
    onSuccess: () => {
      toast({ title: editingLesson ? 'Lesson updated' : 'Lesson created', variant: 'success' });
      qc.invalidateQueries({ queryKey: ['teacher-lessons', moduleId] });
      setIsModalOpen(false);
      form.reset();
      setFormError(null);
    },
    onError: (err) => setFormError(errorMessage(err)),
  });

  const onSubmit = form.handleSubmit((values) => saveMutation.mutate(values));

  if (isLoading) return <div className="p-12 flex justify-center"><Spinner size="lg" /></div>;

  const lessonList = lessons || [];

  return (
    <div className="space-y-6 max-w-full overflow-hidden">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <Link to={courseId ? ROUTES.TEACHER_COURSE_MODULES(courseId) : ROUTES.TEACHER_COURSES} className="text-sm text-text-muted hover:text-text mb-2 inline-block">
            ← Back to Modules
          </Link>
          <h1 className="text-2xl font-bold text-text">Module Lessons</h1>
          <p className="mt-1 text-sm text-text-muted">Add and manage lessons in this module.</p>
        </div>
        <Button variant="primary" onClick={() => openModal()} className="w-full sm:w-auto">
          Add Lesson
        </Button>
      </div>

      {lessonList.length === 0 ? (
        <Card>
          <EmptyState title="No lessons yet" description="Add a lesson to this module." />
        </Card>
      ) : (
        <div className="space-y-3">
          {lessonList.map((lesson: any, index: number) => (
            <Card key={lesson._id} className="p-4">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-center gap-3">
                  <span className="text-xs text-text-muted">{index + 1}.</span>
                  <div>
                    <p className="font-medium text-text">{lesson.title}</p>
                    <Badge variant="info" className="mt-1 capitalize">{lesson.type}</Badge>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <Badge variant={lesson.isPublished ? 'success' : 'default'}>
                    {lesson.isPublished ? 'Published' : 'Draft'}
                  </Badge>
                  <Button variant="outline" size="sm" onClick={() => openModal(lesson)}>Edit</Button>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}

      <Modal open={isModalOpen} onClose={() => setIsModalOpen(false)} title={editingLesson ? 'Edit Lesson' : 'Add Lesson'}>
        <form onSubmit={onSubmit} className="space-y-4">
          <FormField label="Lesson Title" required error={form.formState.errors.title?.message}>
            <Input {...form.register('title')} />
          </FormField>
          <FormField label="Lesson Type" required>
            <Select
              options={[
                { value: 'text', label: 'Text' },
                { value: 'video', label: 'Video' },
                { value: 'pdf', label: 'PDF' },
                { value: 'link', label: 'External Link' },
              ]}
              {...form.register('type')}
            />
          </FormField>
          <FormField label="Content">
            <Textarea rows={4} {...form.register('content')} />
          </FormField>
          <FormField label="Video URL (if video)">
            <Input {...form.register('videoUrl')} placeholder="https://..." />
          </FormField>
          <FormField label="PDF URL (if pdf)">
            <Input {...form.register('pdfUrl')} placeholder="https://..." />
          </FormField>
          <FormField label="External Link (if link)">
            <Input {...form.register('externalLink')} placeholder="https://..." />
          </FormField>
          {formError && <Alert variant="danger">{formError}</Alert>}
          <div className="flex justify-end gap-2 pt-4">
            <Button type="button" variant="ghost" onClick={() => setIsModalOpen(false)}>Cancel</Button>
            <Button type="submit" variant="primary" loading={saveMutation.isPending}>
              {editingLesson ? 'Save Changes' : 'Create'}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}