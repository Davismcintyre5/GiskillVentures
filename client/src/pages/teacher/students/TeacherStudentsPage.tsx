import { useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { request } from '@/api/axios';
import { ROUTES } from '@/utils/constants';
import { Card, Spinner, Button, EmptyState } from '@/components/ui';

export default function TeacherStudentsPage() {
  const navigate = useNavigate();

  const { data: courses, isLoading: loadingCourses } = useQuery({
    queryKey: ['teacher-courses'],
    queryFn: () => request<{ data: any[] }>({ url: '/teacher/courses', method: 'GET' }),
  });

  const courseList = courses?.data || [];

  if (loadingCourses) return <div className="p-12 flex justify-center"><Spinner size="lg" /></div>;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-text">Trainees</h1>
        <p className="mt-1 text-sm text-text-muted">View trainees enrolled in your courses and track progress.</p>
      </div>

      {courseList.length === 0 ? (
        <Card><EmptyState title="No courses" description="You have no courses assigned." /></Card>
      ) : (
        <div className="space-y-4">
          {courseList.map((course: any) => (
            <CourseStudents
              key={course._id}
              course={course}
              onSelectTrainee={(traineeId) => navigate(
                `${ROUTES.TEACHER_ASSESSMENTS}?courseId=${encodeURIComponent(course._id)}&traineeId=${encodeURIComponent(traineeId)}`
              )}
            />
          ))}
        </div>
      )}
    </div>
  );
}

function CourseStudents({
  course,
  onSelectTrainee,
}: {
  course: any;
  onSelectTrainee: (traineeId: string) => void;
}) {
  const { data: trainees, isLoading } = useQuery({
    queryKey: ['course-trainees', course._id],
    queryFn: () => request<{ data: any[] }>({ url: `/teacher/courses/${course._id}/trainees`, method: 'GET' }),
  });

  const list = trainees?.data || [];

  return (
    <Card className="p-5">
      <h2 className="text-lg font-semibold text-text mb-3">{course.title}</h2>
      {isLoading ? (
        <Spinner />
      ) : list.length === 0 ? (
        <p className="text-sm text-text-muted">No trainees enrolled yet.</p>
      ) : (
        <div className="space-y-2">
          {list.map((enrollment: any) => {
            if (!enrollment.trainee?._id) return null;

            return (
              <div key={enrollment._id} className="flex items-center justify-between p-3 rounded border border-border hover:bg-surface-muted">
                <div>
                  <p className="font-medium text-text">{enrollment.trainee.name}</p>
                  <p className="text-xs text-text-muted">{enrollment.trainee.admissionNumber}</p>
                </div>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => onSelectTrainee(enrollment.trainee._id)}
                >
                  Track Progress
                </Button>
              </div>
            );
          })}
        </div>
      )}
    </Card>
  );
}