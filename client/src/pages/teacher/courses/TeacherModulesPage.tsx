import { useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { listModules, createModule, updateModule, deleteModule } from '@/api/teacher/modules';
import { ROUTES } from '@/utils/constants';
import { useToast } from '@/hooks/useToast';
import { errorMessage } from '@/utils/errorMessage';
import { Card, Button, Input, FormField, Modal, Spinner, EmptyState, Alert, Badge } from '@/components/ui';

const moduleSchema = z.object({
  title: z.string().min(3, 'Title required'),
  description: z.string().optional(),
});

type ModuleForm = z.infer<typeof moduleSchema>;

export default function TeacherModulesPage() {
  const { id: courseId } = useParams<{ id: string }>();
  const { toast } = useToast();
  const qc = useQueryClient();
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingModule, setEditingModule] = useState<any>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<any>(null);

  const { data: modules, isLoading } = useQuery({
    queryKey: ['teacher-modules', courseId],
    queryFn: () => listModules(courseId as string),
    enabled: !!courseId,
  });

  const form = useForm<ModuleForm>({ resolver: zodResolver(moduleSchema) });

  const openModal = (mod: any = null) => {
    setEditingModule(mod);
    setFormError(null);
    form.reset({
      title: mod?.title || '',
      description: mod?.description || '',
    });
    setIsModalOpen(true);
  };

  const saveMutation = useMutation({
    mutationFn: async (values: ModuleForm) => {
      if (editingModule) {
        return updateModule(editingModule._id, values);
      }
      return createModule(courseId as string, values);
    },
    onSuccess: () => {
      toast({ title: editingModule ? 'Module updated' : 'Module created', variant: 'success' });
      qc.invalidateQueries({ queryKey: ['teacher-modules', courseId] });
      setIsModalOpen(false);
      form.reset();
      setFormError(null);
    },
    onError: (err) => setFormError(errorMessage(err)),
  });

  const deleteMutation = useMutation({
    mutationFn: deleteModule,
    onSuccess: () => {
      toast({ title: 'Module deleted', variant: 'success' });
      qc.invalidateQueries({ queryKey: ['teacher-modules', courseId] });
      setDeleteTarget(null);
    },
    onError: (err) => toast({ title: 'Failed', message: errorMessage(err), variant: 'danger' }),
  });

  const onSubmit = form.handleSubmit((values) => saveMutation.mutate(values));

  if (isLoading) return <div className="p-12 flex justify-center"><Spinner size="lg" /></div>;

  const moduleList = modules || [];

  return (
    <div className="space-y-6 max-w-full overflow-hidden">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <Link to={ROUTES.TEACHER_COURSES} className="text-sm text-text-muted hover:text-text mb-2 inline-block">
            ← Back to My Courses
          </Link>
          <h1 className="text-2xl font-bold text-text">Course Modules</h1>
          <p className="mt-1 text-sm text-text-muted">Organize the curriculum into modules.</p>
        </div>
        <Button variant="primary" onClick={() => openModal()} className="w-full sm:w-auto">
          Add Module
        </Button>
      </div>

      {moduleList.length === 0 ? (
        <Card>
          <EmptyState title="No modules yet" description="Add a module to start building this course." />
        </Card>
      ) : (
        <div className="space-y-3">
          {moduleList.map((mod: any, index: number) => (
            <Card key={mod._id} className="p-4">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-center gap-3">
                  <span className="flex h-8 w-8 items-center justify-center rounded-full bg-primary/10 text-xs font-bold text-primary">
                    {index + 1}
                  </span>
                  <div>
                    <p className="font-medium text-text">{mod.title}</p>
                    {mod.description && <p className="text-xs text-text-muted">{mod.description}</p>}
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <Badge variant={mod.isPublished ? 'success' : 'default'}>
                    {mod.isPublished ? 'Published' : 'Draft'}
                  </Badge>
                  <Link to={ROUTES.TEACHER_MODULE_LESSONS(courseId as string, mod._id)}>
                    <Button variant="outline" size="sm">Lessons</Button>
                  </Link>
                  <Button variant="outline" size="sm" onClick={() => openModal(mod)}>Edit</Button>
                  <Button variant="danger" size="sm" onClick={() => setDeleteTarget(mod)}>Delete</Button>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}

      <Modal open={isModalOpen} onClose={() => setIsModalOpen(false)} title={editingModule ? 'Edit Module' : 'Add Module'}>
        <form onSubmit={onSubmit} className="space-y-4">
          <FormField label="Module Title" required error={form.formState.errors.title?.message}>
            <Input {...form.register('title')} />
          </FormField>
          <FormField label="Description">
            <Input {...form.register('description')} />
          </FormField>
          {formError && <Alert variant="danger">{formError}</Alert>}
          <div className="flex justify-end gap-2 pt-4">
            <Button type="button" variant="ghost" onClick={() => setIsModalOpen(false)}>Cancel</Button>
            <Button type="submit" variant="primary" loading={saveMutation.isPending}>
              {editingModule ? 'Save Changes' : 'Create'}
            </Button>
          </div>
        </form>
      </Modal>

      <Modal open={!!deleteTarget} onClose={() => setDeleteTarget(null)} title="Delete Module">
        <Alert variant="danger" title="Delete this module?">
          All lessons inside this module will also be removed. This cannot be undone.
        </Alert>
        <div className="flex justify-end gap-2 pt-4">
          <Button variant="ghost" onClick={() => setDeleteTarget(null)}>Cancel</Button>
          <Button variant="danger" onClick={() => deleteMutation.mutate(deleteTarget._id)} loading={deleteMutation.isPending}>
            Delete
          </Button>
        </div>
      </Modal>
    </div>
  );
}