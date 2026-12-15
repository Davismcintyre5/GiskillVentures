import { useQuery } from '@tanstack/react-query';
import { listStudyMaterials } from '@/api/student/materials';
import { errorMessage } from '@/utils/errorMessage';
import type { CourseMaterial } from '@/types/courseMaterial';
import { Alert, Badge, Card, EmptyState, Spinner } from '@/components/ui';

const courseDetails = (material: CourseMaterial) =>
  typeof material.course === 'string'
    ? { _id: material.course, title: 'Course materials' }
    : material.course;

const MaterialContent = ({ material }: { material: CourseMaterial }) => {
  if (material.source === 'upload' && material.type === 'video') {
    return (
      <video
        className="mt-3 max-h-[28rem] w-full rounded-md bg-black"
        controls
        preload="metadata"
        src={material.url}
      >
        Your browser does not support video playback.
      </video>
    );
  }

  if (material.source === 'upload' && material.mimeType.startsWith('image/')) {
    return (
      <a href={material.url} target="_blank" rel="noopener noreferrer" className="mt-3 inline-block">
        <img
          src={material.url}
          alt={material.title}
          loading="lazy"
          className="max-h-80 max-w-full rounded-md border border-border object-contain"
        />
      </a>
    );
  }

  const label = material.type === 'video'
    ? 'Watch video'
    : material.mimeType === 'application/pdf' ? 'Open PDF' : 'Open material';
  return (
    <a
      href={material.url}
      target="_blank"
      rel="noopener noreferrer"
      className="mt-3 inline-flex items-center rounded-md border border-border px-3 py-2 text-sm font-medium text-primary hover:bg-surface-muted"
    >
      {label}
    </a>
  );
};

export default function StudyMaterialsPage() {
  const { data: materials, isLoading, isError, error } = useQuery({
    queryKey: ['trainee-study-materials'],
    queryFn: listStudyMaterials,
  });

  if (isLoading) return <div className="flex justify-center p-12"><Spinner size="lg" /></div>;
  if (isError) return <Alert variant="danger">{errorMessage(error)}</Alert>;

  const groupedMaterials = new Map<string, { title: string; materials: CourseMaterial[] }>();
  (materials || []).forEach((material) => {
    const course = courseDetails(material);
    const group = groupedMaterials.get(course._id) || { title: course.title, materials: [] };
    group.materials.push(material);
    groupedMaterials.set(course._id, group);
  });

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <header>
        <h1 className="text-2xl font-bold text-text">Study Materials</h1>
        <p className="mt-1 text-sm text-text-muted">Resources shared by your trainers for your enrolled courses.</p>
      </header>

      {groupedMaterials.size === 0 ? (
        <Card><EmptyState title="No study materials yet" description="Your trainers' shared course resources will appear here." /></Card>
      ) : (
        Array.from(groupedMaterials.entries()).map(([courseId, group]) => (
          <section key={courseId} className="space-y-3">
            <h2 className="text-lg font-semibold text-text">{group.title}</h2>
            <div className="grid gap-4 lg:grid-cols-2">
              {group.materials.map((material) => (
                <Card key={material._id} className="p-5">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <h3 className="font-semibold text-text">{material.title}</h3>
                    <Badge variant={material.type === 'video' ? 'info' : 'default'}>
                      {material.type === 'video' ? 'Video' : material.type === 'link' ? 'Link' : material.mimeType === 'application/pdf' ? 'PDF' : 'File'}
                    </Badge>
                  </div>
                  {material.description && <p className="mt-2 whitespace-pre-wrap text-sm text-text-muted">{material.description}</p>}
                  <MaterialContent material={material} />
                </Card>
              ))}
            </div>
          </section>
        ))
      )}
    </div>
  );
}
