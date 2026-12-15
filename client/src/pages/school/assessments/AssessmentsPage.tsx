import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  getCourseAssessmentProgress,
  listAssessments,
  type AssessmentRecord,
} from '@/api/school/assessments';
import { listTrainees } from '@/api/school/trainees';
import { listCourses } from '@/api/school/courses';
import type { Trainee } from '@/types/school';
import { QUERY_KEYS } from '@/utils/constants';
import { errorMessage } from '@/utils/errorMessage';
import { Alert, Badge, Card, EmptyState, Select, Spinner } from '@/components/ui';

export default function AssessmentsPage() {
  const [courseId, setCourseId] = useState('');
  const [traineeId, setTraineeId] = useState('');

  const {
    data: traineesData,
    isLoading: isLoadingTrainees,
    isError: isTraineesError,
    error: traineesError,
  } = useQuery({
    queryKey: [...QUERY_KEYS.STUDENTS, 'assessment-options', courseId],
    queryFn: () => listTrainees({ limit: 100, courseId }),
    enabled: Boolean(courseId),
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
  const {
    data: courseProgress,
    isLoading: isLoadingProgress,
    isError: isProgressError,
    error: progressError,
  } = useQuery({
    queryKey: [...QUERY_KEYS.ASSESSMENTS, courseId, traineeId, 'progress'],
    queryFn: () => getCourseAssessmentProgress({ courseId, traineeId }),
    enabled: Boolean(courseId && traineeId),
  });
  const {
    data: assessments,
    isLoading: isLoadingAssessments,
    isError: isAssessmentsError,
    error: assessmentsError,
  } = useQuery({
    queryKey: [...QUERY_KEYS.ASSESSMENTS, courseId, traineeId],
    queryFn: () => listAssessments({ courseId, traineeId }),
    enabled: Boolean(courseId && traineeId),
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-text">Assessments</h1>
        <p className="mt-1 text-sm text-text-muted">
          Select a course and trainee to view completed lessons and any recorded assessment scores. This page is read-only.
        </p>
      </div>

      {(isTraineesError || isCoursesError) && (
        <Alert variant="danger" title="Could not load assessment options">
          {errorMessage(traineesError || coursesError)}
        </Alert>
      )}

      <Card className="grid gap-4 p-5 md:grid-cols-2">
        <div>
          <label className="mb-1 block text-sm font-medium text-text">Course</label>
          <Select
            value={courseId}
            placeholder={isLoadingCourses ? 'Loading courses...' : '-- Select course --'}
            options={courses.map((course: { _id: string; title: string }) => ({
              value: course._id,
              label: course.title,
            }))}
            onChange={(event) => {
              setCourseId(event.target.value);
              setTraineeId('');
            }}
          />
        </div>
        <div>
          <label className="mb-1 block text-sm font-medium text-text">Trainee</label>
          <Select
            value={traineeId}
            placeholder={
              !courseId
                ? 'Select a course first'
                : isLoadingTrainees
                  ? 'Loading trainees...'
                  : trainees.length
                    ? '-- Select trainee --'
                    : 'No trainees enrolled'
            }
            options={trainees.map((trainee) => ({
              value: trainee._id,
              label: `${trainee.name} (${trainee.admissionNumber})`,
            }))}
            disabled={!courseId || isLoadingTrainees || !trainees.length}
            onChange={(event) => setTraineeId(event.target.value)}
          />
        </div>
      </Card>

      {!courseId || !traineeId ? (
        <Card>
          <EmptyState
            title="Choose a course and trainee"
            description="Select both to view course progress and assessment results."
          />
        </Card>
      ) : isLoadingProgress || isLoadingAssessments ? (
        <div className="flex justify-center p-8"><Spinner /></div>
      ) : isProgressError ? (
        <Alert variant="danger" title="Could not load course progress">
          {errorMessage(progressError)}
        </Alert>
      ) : isAssessmentsError ? (
        <Alert variant="danger" title="Could not load assessments">
          {errorMessage(assessmentsError)}
        </Alert>
      ) : (
        <div className="space-y-5">
          <Card className="p-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-lg font-semibold text-text">Course progress</h2>
                <p className="mt-1 text-sm text-text-muted">
                  {courseProgress?.completedLessons} of {courseProgress?.totalLessons} lessons completed
                </p>
              </div>
              <Badge variant={courseProgress?.enrollmentStatus === 'completed' ? 'success' : 'info'}>
                {courseProgress?.enrollmentStatus === 'completed'
                  ? 'Course completed'
                  : `${courseProgress?.percent || 0}% complete`}
              </Badge>
            </div>
            <div className="mt-4 h-2 w-full overflow-hidden rounded-full bg-surface-muted ring-1 ring-inset ring-border">
              <div
                className="h-full bg-primary transition-all dark:bg-sky-400"
                style={{ width: `${courseProgress?.percent || 0}%` }}
              />
            </div>
          </Card>

          {courseProgress?.modules.length ? courseProgress.modules.map((module) => (
            <Card key={module._id} className="p-5">
              <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
                <h3 className="font-semibold text-text">{module.title}</h3>
                <Badge variant={module.percent === 100 ? 'success' : module.percent > 0 ? 'info' : 'default'}>
                  {module.completedLessons} / {module.totalLessons} lessons
                </Badge>
              </div>
              {module.lessons.length ? (
                <ul className="divide-y divide-border">
                  {module.lessons.map((lesson) => (
                    <li key={lesson._id} className="flex flex-wrap items-center justify-between gap-2 py-3">
                      <div>
                        <p className="text-sm font-medium text-text">{lesson.title}</p>
                        <p className="text-xs capitalize text-text-muted">{lesson.type}</p>
                      </div>
                      <Badge variant={lesson.completed ? 'success' : 'default'}>
                        {lesson.completed ? 'Done' : 'Not done'}
                      </Badge>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-sm text-text-muted">No published lessons in this module.</p>
              )}
            </Card>
          )) : (
            <Card>
              <EmptyState title="No published lessons" description="This course has no published modules or lessons." />
            </Card>
          )}

          <section className="space-y-3">
            <h2 className="text-lg font-semibold text-text">Recorded score assessments</h2>
            {assessments?.length ? (
              <Card className="overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[850px] text-left text-sm">
                    <thead className="bg-surface-muted">
                      <tr>
                        <th className="px-5 py-3 font-medium text-text-muted">Date</th>
                        <th className="px-5 py-3 font-medium text-text-muted">Assessment</th>
                        <th className="px-5 py-3 font-medium text-text-muted">Type</th>
                        <th className="px-5 py-3 font-medium text-text-muted">Score</th>
                        <th className="px-5 py-3 font-medium text-text-muted">Result</th>
                        <th className="px-5 py-3 font-medium text-text-muted">Feedback</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border">
                      {assessments.map((assessment: AssessmentRecord) => (
                        <tr key={assessment._id}>
                          <td className="whitespace-nowrap px-5 py-3 text-text-muted">
                            {new Date(assessment.assessedAt || assessment.createdAt).toLocaleDateString()}
                          </td>
                          <td className="px-5 py-3 font-medium text-text">{assessment.title}</td>
                          <td className="px-5 py-3 capitalize text-text-muted">{assessment.type}</td>
                          <td className="px-5 py-3 font-mono text-text">
                            {assessment.score ?? '—'} / {assessment.maxScore}
                          </td>
                          <td className="px-5 py-3">
                            <Badge variant={assessment.passed ? 'success' : 'danger'}>
                              {assessment.passed ? 'Passed' : 'Not passed'}
                            </Badge>
                          </td>
                          <td className="px-5 py-3 text-text-muted">{assessment.feedback || '—'}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </Card>
            ) : (
              <p className="text-sm text-text-muted">
                No separate score assessments recorded. Lesson completion is shown above.
              </p>
            )}
          </section>
        </div>
      )}
    </div>
  );
}
