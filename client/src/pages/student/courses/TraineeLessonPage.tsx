import { useParams, Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { request } from '@/api/axios';
import { ROUTES } from '@/utils/constants';
import { Card, Spinner, Badge, Alert } from '@/components/ui';

export default function TraineeLessonPage() {
  const { id: courseId, lessonId } = useParams<{ id: string; lessonId: string }>();

  const { data: lesson, isLoading, isError, error } = useQuery({
    queryKey: ['trainee-lesson', courseId, lessonId],
    queryFn: () => request<{ data: any }>({ url: `/trainee/courses/${courseId}/lessons/${lessonId}`, method: 'GET' }),
    enabled: !!courseId && !!lessonId,
  });

  if (isLoading) return <div className="p-12 flex justify-center"><Spinner size="lg" /></div>;
  if (isError) return <div className="p-12"><Alert variant="danger" title="Error">{error instanceof Error ? error.message : 'Failed to load'}</Alert></div>;

  const lessonData = lesson?.data;

  return (
    <div className="max-w-4xl space-y-6">
      <div>
        <Link to={ROUTES.TRAINEE_COURSE(courseId as string)} className="text-sm text-text-muted hover:text-text mb-2 inline-block">
          ← Back to Course
        </Link>
        <h1 className="text-2xl font-bold text-text">{lessonData?.title}</h1>
        <div className="mt-2 flex items-center gap-2">
          <Badge variant="info" className="capitalize">{lessonData?.type}</Badge>
          {lessonData?.completed && <Badge variant="success">Completed</Badge>}
        </div>
      </div>

      <Card className="p-6">
        {lessonData?.type === 'text' && (
          <div className="prose prose-sm max-w-none text-text">
            {lessonData?.content || 'No content provided.'}
          </div>
        )}

        {lessonData?.type === 'video' && (
          <div className="aspect-video bg-black rounded">
            <video controls className="w-full h-full rounded" src={lessonData?.videoUrl} />
          </div>
        )}

        {lessonData?.type === 'pdf' && (
          <div className="text-center">
            <p className="text-sm text-text-muted mb-4">PDF Lesson</p>
            <a href={lessonData?.pdfUrl} target="_blank" rel="noopener noreferrer">
              <span className="text-primary underline">Open PDF</span>
            </a>
          </div>
        )}

        {lessonData?.type === 'link' && (
          <div className="text-center">
            <p className="text-sm text-text-muted mb-4">External Link</p>
            <a href={lessonData?.externalLink} target="_blank" rel="noopener noreferrer">
              <span className="text-primary underline">Open Link</span>
            </a>
          </div>
        )}
      </Card>
    </div>
  );
}