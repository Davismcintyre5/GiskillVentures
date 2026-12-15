import { useEffect, useState, type ChangeEvent, type FormEvent } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { request } from '@/api/axios';
import {
  deleteTeacherMaterial,
  listTeacherMaterials,
  saveTeacherMaterial,
  type TeacherCourse,
} from '@/api/teacher/materials';
import { useToast } from '@/hooks/useToast';
import { errorMessage } from '@/utils/errorMessage';
import { ALLOWED_DOC_TYPES, ALLOWED_IMAGE_TYPES, ALLOWED_VIDEO_TYPES, MAX_IMAGE_MB, MAX_PDF_MB, MAX_VIDEO_MB, validateFile } from '@/utils/fileValidation';
import type { ApiResponse } from '@/types/common';
import type { CourseMaterial, CourseMaterialDraft, MaterialInputMode } from '@/types/courseMaterial';
import {
  Alert,
  Badge,
  Button,
  Card,
  EmptyState,
  FormField,
  Input,
  Modal,
  Select,
  Spinner,
  Textarea,
} from '@/components/ui';

const emptyDraft = (courseId = ''): CourseMaterialDraft => ({
  courseId,
  title: '',
  description: '',
  mode: 'file',
  url: '',
  file: null,
});

const EMPTY_COURSES: TeacherCourse[] = [];

const getMaterialMode = (material: CourseMaterial): MaterialInputMode => {
  if (material.source === 'upload') return material.type === 'video' ? 'video-file' : 'file';
  return material.type === 'video' ? 'video-link' : 'external-link';
};

const modeSource = (mode: MaterialInputMode) =>
  mode === 'video-link' || mode === 'external-link' ? 'link' : 'upload';

const modeType = (mode: MaterialInputMode) =>
  mode === 'video-file' || mode === 'video-link' ? 'video' : mode === 'external-link' ? 'link' : 'file';

const getFileError = (file: File, mode: MaterialInputMode) => {
  if (mode === 'video-file') {
    const allowedTypes = [...ALLOWED_VIDEO_TYPES, 'video/quicktime'];
    const result = validateFile(file, { maxMb: MAX_VIDEO_MB, allowedTypes });
    return result.ok ? null : result.reason;
  }

  const allowedTypes = [...ALLOWED_DOC_TYPES, ...ALLOWED_IMAGE_TYPES, 'image/gif'];
  const maxMb = file.type === 'application/pdf' ? MAX_PDF_MB : MAX_IMAGE_MB;
  const result = validateFile(file, { maxMb, allowedTypes });
  return result.ok ? null : result.reason;
};

export default function TeacherMaterialsPage() {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const [filterCourseId, setFilterCourseId] = useState('');
  const [draft, setDraft] = useState<CourseMaterialDraft>(emptyDraft());
  const [editingMaterial, setEditingMaterial] = useState<CourseMaterial | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<CourseMaterial | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [fileError, setFileError] = useState<string | null>(null);

  const coursesQuery = useQuery({
    queryKey: ['teacher-material-courses'],
    queryFn: async () => {
      const res = await request<ApiResponse<TeacherCourse[]>>({
        url: '/teacher/courses',
        method: 'GET',
      });
      return res.data;
    },
  });
  const courses = coursesQuery.data || EMPTY_COURSES;

  useEffect(() => {
    if (!draft.courseId && courses.length) {
      setDraft((current) => ({ ...current, courseId: courses[0]._id }));
    }
  }, [courses, draft.courseId]);

  const materialsQuery = useQuery({
    queryKey: ['teacher-materials', filterCourseId],
    queryFn: () => listTeacherMaterials(filterCourseId || undefined),
  });

  const saveMutation = useMutation({
    mutationFn: ({ id, materialDraft }: { id: string | null; materialDraft: CourseMaterialDraft }) =>
      saveTeacherMaterial(id, materialDraft),
    onSuccess: () => {
      toast({ title: editingMaterial ? 'Material updated' : 'Material added', variant: 'success' });
      queryClient.invalidateQueries({ queryKey: ['teacher-materials'] });
      setEditingMaterial(null);
      setDraft(emptyDraft(courses[0]?._id || ''));
      setFileError(null);
      setFormError(null);
    },
    onError: (error) => setFormError(errorMessage(error)),
  });

  const deleteMutation = useMutation({
    mutationFn: deleteTeacherMaterial,
    onSuccess: () => {
      toast({ title: 'Material deleted', variant: 'success' });
      queryClient.invalidateQueries({ queryKey: ['teacher-materials'] });
      setDeleteTarget(null);
    },
    onError: (error) => toast({ title: 'Could not delete material', message: errorMessage(error), variant: 'danger' }),
  });

  const handleFileChange = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0] || null;
    setDraft((current) => ({ ...current, file }));
    setFileError(file ? getFileError(file, draft.mode) : null);
  };

  const openEditor = (material: CourseMaterial) => {
    setEditingMaterial(material);
    setFormError(null);
    setFileError(null);
    setDraft({
      courseId: typeof material.course === 'string' ? material.course : material.course._id,
      title: material.title,
      description: material.description || '',
      mode: getMaterialMode(material),
      url: material.source === 'link' ? material.url : '',
      file: null,
    });
  };

  const cancelEdit = () => {
    setEditingMaterial(null);
    setDraft(emptyDraft(courses[0]?._id || ''));
    setFormError(null);
    setFileError(null);
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setFormError(null);
    const source = modeSource(draft.mode);
    const type = modeType(draft.mode);
    if (!draft.courseId) {
      setFormError('Choose a course for this material.');
      return;
    }
    if (source === 'upload' && !draft.file &&
      !(editingMaterial?.source === 'upload' && editingMaterial.type === type)) {
      setFormError('Choose a file to upload.');
      return;
    }
    if (source === 'link' && !draft.url.trim()) {
      setFormError('Enter the external URL.');
      return;
    }
    if (fileError) return;
    saveMutation.mutate({ id: editingMaterial?._id || null, materialDraft: draft });
  };

  if (coursesQuery.isLoading) return <div className="flex justify-center p-12"><Spinner size="lg" /></div>;

  const materials = materialsQuery.data || [];

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <header>
        <h1 className="text-2xl font-bold text-text">Course Materials</h1>
        <p className="mt-1 text-sm text-text-muted">
          Share PDFs, images, videos, and useful links with trainees in your assigned courses.
        </p>
      </header>

      {coursesQuery.isError && <Alert variant="danger">{errorMessage(coursesQuery.error)}</Alert>}
      {coursesQuery.isError ? null : courses.length === 0 ? (
        <Card><EmptyState title="No assigned courses" description="Materials can be added after a course is assigned to you." /></Card>
      ) : (
        <>
          <Card className="p-5">
            <h2 className="mb-4 text-lg font-semibold text-text">
              {editingMaterial ? 'Edit Material' : 'Add Material'}
            </h2>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid gap-4 md:grid-cols-2">
                <FormField label="Course" required>
                  <Select
                    value={draft.courseId}
                    onChange={(event) => setDraft((current) => ({ ...current, courseId: event.target.value }))}
                    options={courses.map((course) => ({ value: course._id, label: course.title }))}
                    placeholder="Select a course"
                  />
                </FormField>
                <FormField label="Material type" required>
                  <Select
                    value={draft.mode}
                    onChange={(event) => {
                      const mode = event.target.value as MaterialInputMode;
                      setDraft((current) => ({ ...current, mode, file: null }));
                      setFileError(null);
                    }}
                    options={[
                      { value: 'file', label: 'PDF or image upload' },
                      { value: 'video-file', label: 'Video upload' },
                      { value: 'video-link', label: 'Video link' },
                      { value: 'external-link', label: 'External link' },
                    ]}
                  />
                </FormField>
              </div>
              <FormField label="Title" required>
                <Input
                  value={draft.title}
                  onChange={(event) => setDraft((current) => ({ ...current, title: event.target.value }))}
                  maxLength={160}
                  required
                />
              </FormField>
              <FormField label="Description">
                <Textarea
                  rows={3}
                  value={draft.description}
                  onChange={(event) => setDraft((current) => ({ ...current, description: event.target.value }))}
                  maxLength={2000}
                />
              </FormField>
              {modeSource(draft.mode) === 'upload' ? (
                <FormField
                  label={draft.mode === 'video-file' ? 'Video file' : 'PDF or image file'}
                  required={!editingMaterial || editingMaterial.source !== 'upload' || editingMaterial.type !== modeType(draft.mode)}
                  hint={draft.mode === 'video-file' ? 'MP4, WebM, or MOV; up to 100 MB.' : 'PDF up to 10 MB or image up to 5 MB.'}
                >
                  <Input
                    type="file"
                    accept={draft.mode === 'video-file'
                      ? '.mp4,.webm,.mov,video/mp4,video/webm,video/quicktime'
                      : '.pdf,.jpg,.jpeg,.png,.webp,.gif,application/pdf,image/jpeg,image/png,image/webp,image/gif'}
                    onChange={handleFileChange}
                  />
                  {editingMaterial?.source === 'upload' && !draft.file && (
                    <p className="mt-1 text-xs text-text-muted">Current file: {editingMaterial.fileName}</p>
                  )}
                  {fileError && <p className="mt-1 text-sm text-danger">{fileError}</p>}
                </FormField>
              ) : (
                <FormField label={draft.mode === 'video-link' ? 'Video URL' : 'External URL'} required>
                  <Input
                    type="url"
                    value={draft.url}
                    onChange={(event) => setDraft((current) => ({ ...current, url: event.target.value }))}
                    placeholder="https://..."
                    required
                  />
                </FormField>
              )}
              {formError && <Alert variant="danger">{formError}</Alert>}
              <div className="flex flex-wrap justify-end gap-2">
                {editingMaterial && <Button type="button" variant="ghost" onClick={cancelEdit}>Cancel edit</Button>}
                <Button type="submit" variant="primary" loading={saveMutation.isPending}>
                  {editingMaterial ? 'Save changes' : 'Add material'}
                </Button>
              </div>
            </form>
          </Card>

          <section className="space-y-4">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <h2 className="text-lg font-semibold text-text">Materials Library</h2>
                <p className="text-sm text-text-muted">Edit or remove materials shared with trainees.</p>
              </div>
              <div className="w-full sm:max-w-xs">
                <FormField label="Filter by course">
                  <Select
                    value={filterCourseId}
                    onChange={(event) => setFilterCourseId(event.target.value)}
                    options={[
                      { value: '', label: 'All assigned courses' },
                      ...courses.map((course) => ({ value: course._id, label: course.title })),
                    ]}
                  />
                </FormField>
              </div>
            </div>

            {materialsQuery.isLoading ? (
              <div className="flex justify-center p-8"><Spinner /></div>
            ) : materialsQuery.isError ? (
              <Alert variant="danger">{errorMessage(materialsQuery.error)}</Alert>
            ) : materials.length === 0 ? (
              <Card><EmptyState title="No materials yet" description="Add a material above to make it available to enrolled trainees." /></Card>
            ) : (
              <div className="space-y-3">
                {materials.map((material) => (
                  <Card key={material._id} className="p-4">
                    <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                      <div className="min-w-0">
                        <div className="mb-1 flex flex-wrap items-center gap-2">
                          <h3 className="font-semibold text-text">{material.title}</h3>
                          <Badge variant={material.type === 'video' ? 'info' : 'default'}>
                            {material.type === 'video' ? 'Video' : material.type === 'link' ? 'Link' : material.mimeType === 'application/pdf' ? 'PDF' : 'File'}
                          </Badge>
                        </div>
                        <p className="text-xs font-medium text-text-muted">
                          {typeof material.course === 'string' ? 'Course' : material.course.title}
                        </p>
                        {material.description && <p className="mt-2 whitespace-pre-wrap text-sm text-text-muted">{material.description}</p>}
                        <a
                          href={material.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="mt-2 inline-block break-all text-sm text-primary hover:underline"
                        >
                          {material.source === 'upload' ? material.fileName : material.url}
                        </a>
                      </div>
                      <div className="flex shrink-0 gap-2">
                        <Button variant="outline" size="sm" onClick={() => openEditor(material)}>Edit</Button>
                        <Button variant="danger" size="sm" onClick={() => setDeleteTarget(material)}>Delete</Button>
                      </div>
                    </div>
                  </Card>
                ))}
              </div>
            )}
          </section>
        </>
      )}

      <Modal open={!!deleteTarget} onClose={() => setDeleteTarget(null)} title="Delete material">
        <p className="text-sm text-text-muted">
          Delete “{deleteTarget?.title}”? Trainees will no longer see this material.
        </p>
        <div className="mt-5 flex justify-end gap-2">
          <Button variant="ghost" onClick={() => setDeleteTarget(null)}>Cancel</Button>
          <Button
            variant="danger"
            loading={deleteMutation.isPending}
            onClick={() => deleteTarget && deleteMutation.mutate(deleteTarget._id)}
          >
            Delete
          </Button>
        </div>
      </Modal>
    </div>
  );
}
