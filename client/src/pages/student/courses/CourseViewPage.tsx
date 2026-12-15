import { useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { request } from '@/api/axios';
import { ROUTES } from '@/utils/constants';
import { Card, Spinner, Badge, Button, Alert, EmptyState } from '@/components/ui';

export default function CourseViewPage() {
  const { id } = useParams<{ id: string }>();
  const [expandedModule, setExpandedModule] = useState<string | null>(null);

  const { data: course, isLoading, isError, error } = useQuery({
    queryKey: ['trainee-course', id],
    queryFn: () => request<{ data: any }>({ url: `/trainee/courses/${id}`, method: 'GET' }),
    enabled: !!id,
  });

  if (isLoading) return <div className="p-12 flex justify-center"><Spinner size="lg" /></div>;
  if (isError) return <div className="p-12"><Alert variant="danger" title="Error">{error instanceof Error ? error.message : 'Failed to load course'}</Alert></div>;

  const courseData = course?.data;
  const modules = courseData?.modules || [];

  return (
    <div className="space-y-6">
      <div>
        <Link to={ROUTES.TRAINEE_COURSES} className="text-sm text-text-muted hover:text-text mb-2 inline-block">
          ← Back to My Courses
        </Link>
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="text-2xl font-bold text-text">{courseData?.title}</h1>
          {courseData?.enrollmentStatus === 'completed' && (
            <Badge variant="success">Completed</Badge>
          )}
        </div>
        <p className="text-sm text-text-muted mt-1">{courseData?.description}</p>
      </div>

      <Card className="p-6">
        <h2 className="text-lg font-semibold text-text mb-4">Course Content</h2>
        
        {modules.length === 0 ? (
          <EmptyState 
            title="No content yet" 
            description="This course's modules and lessons will appear here once they are published." 
          />
        ) : (
          <div className="space-y-4">
            {modules.map((mod: any, index: number) => (
              <div key={mod._id} className="border border-border rounded-lg overflow-hidden">
                <button
                  onClick={() => setExpandedModule(expandedModule === mod._id ? null : mod._id)}
                  className="w-full flex items-center justify-between p-4 bg-surface-muted hover:bg-border/50 transition-colors text-left"
                >
                  <div className="flex items-center gap-3">
                    <span className="flex h-8 w-8 items-center justify-center rounded-full bg-primary/10 text-xs font-bold text-primary">
                      {index + 1}
                    </span>
                    <div>
                      <p className="font-medium text-text">{mod.title}</p>
                      {mod.description && <p className="text-xs text-text-muted">{mod.description}</p>}
                    </div>
                  </div>
                  <span className="text-text-muted">{expandedModule === mod._id ? '−' : '+'}</span>
                </button>
                
                {expandedModule === mod._id && (
                  <div className="p-4 bg-surface divide-y divide-border">
                    {mod.lessons.length === 0 ? (
                      <p className="text-sm text-text-muted">No lessons in this module yet.</p>
                    ) : (
                      mod.lessons.map((lesson: any, lIndex: number) => (
                        <div key={lesson._id} className="py-3 flex items-center justify-between">
                          <div className="flex items-center gap-3">
                            <span className="text-xs text-text-muted">{lIndex + 1}.</span>
                            <div>
                              <p className="text-sm font-medium text-text">{lesson.title}</p>
                              <p className="text-xs text-text-muted capitalize">{lesson.type}</p>
                            </div>
                          </div>
                          <div className="flex items-center gap-2">
                            {lesson.completed && <Badge variant="success">Completed</Badge>}
                            <Button 
                              variant="outline" 
                              size="sm"
                              onClick={() => {
                                // Navigate to lesson view
                                // window.location.href = ROUTES.TRAINEE_LESSON(id as string, lesson._id);
                              }}
                            >
                              Open
                            </Button>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
}