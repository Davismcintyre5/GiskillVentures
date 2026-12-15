import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { request } from '@/api/axios';
import { useToast } from '@/hooks/useToast';
import { errorMessage } from '@/utils/errorMessage';
import {
  Alert,
  Badge,
  Button,
  Card,
  Checkbox,
  EmptyState,
  Select,
  Spinner,
} from '@/components/ui';

export default function TeacherAssessmentsPage() {
  const [searchParams] = useSearchParams();
  const [courseId, setCourseId] = useState(() => searchParams.get('courseId') || '');
  const [selectedTraineeIds, setSelectedTraineeIds] = useState<string[]>(() => {
    const traineeId = searchParams.get('traineeId');
    return traineeId ? [traineeId] : [];
  });

  const { data: courses, isLoading: loadingCourses } = useQuery({
    queryKey: ['teacher-courses'],
    queryFn: () => request<{ data: any[] }>({ url: '/teacher/courses', method: 'GET' }),
  });

  const courseList = courses?.data || [];
  const selectedCourse = courseList.find((course) => course._id === courseId);

  const { data: trainees, isLoading: loadingTrainees } = useQuery({
    queryKey: ['course-trainees', courseId],
    queryFn: () => request<{ data: any[] }>({
      url: `/teacher/courses/${courseId}/trainees`,
      method: 'GET',
    }),
    enabled: !!courseId,
  });

  const traineeList = trainees?.data || [];
  const selectedTrainees = traineeList
    .map((enrollment) => enrollment.trainee)
    .filter((trainee) => selectedTraineeIds.includes(trainee?._id));

  const handleCourseChange = (value: string) => {
    setCourseId(value);
    setSelectedTraineeIds([]);
  };

  const toggleTrainee = (traineeId: string) => {
    setSelectedTraineeIds((current) =>
      current.includes(traineeId)
        ? current.filter((id) => id !== traineeId)
        : [...current, traineeId]
    );
  };

  const toggleAllTrainees = () => {
    const traineeIds = traineeList
      .map((enrollment) => enrollment.trainee?._id)
      .filter(Boolean);

    setSelectedTraineeIds((current) =>
      traineeIds.length > 0 && current.length === traineeIds.length ? [] : traineeIds
    );
  };

  if (loadingCourses) {
    return <div className="p-12 flex justify-center"><Spinner size="lg" /></div>;
  }

  return (
    <div className="space-y-6 max-w-full overflow-hidden">
      <div>
        <h1 className="text-2xl font-bold text-text">Assessments</h1>
        <p className="mt-1 text-sm text-text-muted">
          Choose a course and one or more trainees, then mark lessons as done.
        </p>
      </div>

      {courseList.length === 0 ? (
        <Card><EmptyState title="No courses" description="You have no courses assigned." /></Card>
      ) : (
        <>
          <Card className="p-5">
            <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,2fr)]">
              <div>
                <label className="mb-1 block text-sm font-medium text-text">Course</label>
                <Select
                  value={courseId}
                  options={courseList.map((course) => ({
                    value: course._id,
                    label: course.title,
                  }))}
                  placeholder="Select a course"
                  onChange={(event) => handleCourseChange(event.target.value)}
                />
              </div>
              <div>
                <div className="mb-2 flex items-center justify-between gap-3">
                  <label className="block text-sm font-medium text-text">Trainees</label>
                  {courseId && traineeList.length > 0 && (
                    <Checkbox
                      id="select-all-trainees"
                      label="Select all"
                      checked={
                        selectedTraineeIds.length === traineeList.length &&
                        traineeList.length > 0
                      }
                      onChange={toggleAllTrainees}
                    />
                  )}
                </div>
                {!courseId ? (
                  <p className="text-sm text-text-muted">Select a course to view trainees.</p>
                ) : loadingTrainees ? (
                  <div className="flex items-center gap-2 text-sm text-text-muted">
                    <Spinner size="sm" />
                    Loading trainees...
                  </div>
                ) : traineeList.length === 0 ? (
                  <p className="text-sm text-text-muted">No trainees enrolled in this course.</p>
                ) : (
                  <div className="grid gap-2 sm:grid-cols-2">
                    {traineeList.map((enrollment) => {
                      const trainee = enrollment.trainee;
                      if (!trainee?._id) return null;

                      return (
                        <Checkbox
                          key={trainee._id}
                          id={`trainee-${trainee._id}`}
                          label={`${trainee.name} (${trainee.admissionNumber})`}
                          checked={selectedTraineeIds.includes(trainee._id)}
                          onChange={() => toggleTrainee(trainee._id)}
                        />
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          </Card>

          {courseId && selectedCourse && selectedTrainees.length > 0 && (
            <div className="space-y-6">
              {selectedTrainees.map((trainee) => (
                <AssessmentDetails
                  key={trainee._id}
                  course={selectedCourse}
                  trainee={trainee}
                />
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
}

function AssessmentDetails({ course, trainee }: { course: any; trainee: any }) {
  const { toast } = useToast();
  const qc = useQueryClient();

  const queryKey = ['course-assessment', course._id, trainee._id];

  const { data, isLoading, isError, error } = useQuery({
    queryKey,
    queryFn: () => request<{ data: any }>({
      url: `/teacher/courses/${course._id}/trainees/${trainee._id}/assessment`,
      method: 'GET',
    }),
  });

  const markMutation = useMutation({
    mutationFn: ({ lessonId, complete }: { lessonId: string; complete: boolean }) =>
      request({
        url: `/teacher/courses/${course._id}/lessons/${lessonId}/${complete ? 'complete' : 'uncomplete'}`,
        method: 'POST',
        data: { traineeId: trainee._id },
      }),
    onSuccess: () => {
      toast({ title: 'Progress updated', variant: 'success' });
      qc.invalidateQueries({ queryKey });
      qc.invalidateQueries({ queryKey: ['trainee-progress'] });
    },
    onError: (err) => toast({
      title: 'Failed to update progress',
      message: errorMessage(err),
      variant: 'danger',
    }),
  });

  if (isLoading) return <div className="flex justify-center p-8"><Spinner /></div>;
  if (isError) {
    return (
      <Alert variant="danger" title="Could not load assessment">
        {error instanceof Error ? error.message : 'Failed to load assessment'}
      </Alert>
    );
  }

  const assessment = data?.data;
  const modules = assessment?.modules || [];

  return (
    <div className="space-y-4">
      <Card className="p-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-lg font-semibold text-text">{course.title}</h2>
            <p className="text-sm text-text-muted">
              {[trainee.admissionNumber, trainee.email, trainee.phone].filter(Boolean).join(' · ')}
            </p>
          </div>
          <Badge variant={assessment?.enrollmentStatus === 'completed' ? 'success' : 'info'}>
            {assessment?.enrollmentStatus === 'completed'
              ? 'Course completed'
              : `${assessment?.percent || 0}% complete`}
          </Badge>
        </div>
        <p className="mt-3 text-sm text-text-muted">
          {assessment?.completedLessons || 0} of {assessment?.totalLessons || 0} lessons done
        </p>
        <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-surface-muted ring-1 ring-inset ring-border">
          <div
            className="h-full bg-primary transition-all dark:bg-sky-400"
            style={{ width: `${assessment?.percent || 0}%` }}
          />
        </div>
      </Card>

      {modules.length === 0 ? (
        <Card><EmptyState title="No modules" description="This course has no published modules." /></Card>
      ) : (
        modules.map((module: any) => (
          <Card key={module._id} className="p-5">
            <div className="mb-3 flex items-center justify-between gap-3">
              <div>
                <h3 className="font-semibold text-text">{module.title}</h3>
                <p className="text-xs text-text-muted">
                  {module.completedLessons} of {module.totalLessons} lessons done
                </p>
              </div>
              <Badge variant={module.percent >= 100 ? 'success' : module.percent > 0 ? 'info' : 'default'}>
                {module.percent}%
              </Badge>
            </div>
            <div className="space-y-2">
              {module.lessons?.map((lesson: any) => (
                <div
                  key={lesson._id}
                  className="flex flex-col gap-2 rounded border border-border p-3 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div>
                    <p className="text-sm font-medium text-text">{lesson.title}</p>
                    <p className="text-xs text-text-muted">{lesson.type}</p>
                  </div>
                  <Button
                    variant={lesson.completed ? 'outline' : 'primary'}
                    size="sm"
                    disabled={assessment?.enrollmentStatus === 'completed'}
                    loading={markMutation.isPending}
                    onClick={() => markMutation.mutate({
                      lessonId: lesson._id,
                      complete: !lesson.completed,
                    })}
                  >
                    {assessment?.enrollmentStatus === 'completed'
                      ? 'Done'
                      : lesson.completed ? 'Mark Not Done' : 'Mark Done'}
                  </Button>
                </div>
              ))}
            </div>
          </Card>
        ))
      )}
    </div>
  );
}
