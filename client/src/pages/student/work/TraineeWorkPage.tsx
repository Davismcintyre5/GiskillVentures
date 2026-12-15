import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { api, request } from '@/api/axios';
import { getMyResults } from '@/api/student/results';
import { ROUTES } from '@/utils/constants';
import { downloadBlob } from '@/utils/download';
import { useToast } from '@/hooks/useToast';
import { errorMessage } from '@/utils/errorMessage';
import {
  Badge,
  Button,
  Card,
  EmptyState,
  Input,
  Select,
  Spinner,
  Textarea,
} from '@/components/ui';

const downloadWorkFile = async ({
  courseId,
  type,
  itemId,
  filename,
}: {
  courseId: string;
  type: 'assignment' | 'quiz';
  itemId: string;
  filename: string;
}) => {
  const response = await api.get(
    `/trainee/work/${courseId}/download/${type}/${itemId}`,
    { responseType: 'blob' }
  );
  downloadBlob(response.data, filename);
};

export default function TraineeWorkPage() {
  const [courseId, setCourseId] = useState('');
  const { data: courses, isLoading } = useQuery({
    queryKey: ['trainee-courses'],
    queryFn: () => request<{ data: any[] }>({ url: '/trainee/courses', method: 'GET' }),
  });

  if (isLoading) return <div className="p-12 flex justify-center"><Spinner size="lg" /></div>;
  const courseList = courses?.data || [];
  const selectedEnrollment = courseList.find(
    (enrollment) => enrollment.course?._id === courseId,
  );

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-text">Assignments & Quizzes</h1>
        <p className="mt-1 text-sm text-text-muted">
          Complete your course work and view marked results.
        </p>
      </div>

      {courseList.length === 0 ? (
        <Card><EmptyState title="No courses" description="You are not enrolled in any courses." /></Card>
      ) : (
        <>
          <Card className="p-5">
            <label className="mb-1 block text-sm font-medium text-text">Course</label>
            <Select
              value={courseId}
              options={courseList.map((enrollment) => ({
                value: enrollment.course?._id,
                label: enrollment.course?.title,
              }))}
              placeholder="Select a course"
              onChange={(event) => setCourseId(event.target.value)}
            />
          </Card>
          {courseId && selectedEnrollment?.status === 'completed' ? (
            <Card className="p-6">
              <EmptyState title="Course completed" description="You have completed this course." />
            </Card>
          ) : courseId ? (
            <WorkPanel courseId={courseId} />
          ) : null}
        </>
      )}
    </div>
  );
}

function WorkPanel({ courseId }: { courseId: string }) {
  const { data, isLoading } = useQuery({
    queryKey: ['trainee-work', courseId],
    queryFn: () => request<{ data: any }>({
      url: `/trainee/work/${courseId}`,
      method: 'GET',
    }),
  });

  const { data: results } = useQuery({
    queryKey: ['trainee-results'],
    queryFn: getMyResults,
  });

  if (isLoading) return <div className="flex justify-center p-8"><Spinner /></div>;
  const work = data?.data || { assignments: [], quizzes: [] };
  const resultList = [
    ...(results?.quizzes || []),
    ...(results?.assignments || []),
  ];

  return (
    <div className="space-y-6">
      <section className="space-y-3">
        <h2 className="text-lg font-semibold text-text">Assignments</h2>
        {work.assignments.length === 0 ? (
          <Card><EmptyState title="No assignments" description="No assignments are published for this course." /></Card>
        ) : work.assignments.map((assignment: any) => (
          <AssignmentPanel key={assignment._id} courseId={courseId} assignment={assignment} />
        ))}
      </section>

      <section className="space-y-3">
        <h2 className="text-lg font-semibold text-text">Quizzes</h2>
        {work.quizzes.length === 0 ? (
          <Card><EmptyState title="No quizzes" description="No quizzes are published for this course." /></Card>
        ) : work.quizzes.map((quiz: any) => (
          <QuizPanel key={quiz._id} courseId={courseId} quiz={quiz} />
        ))}
      </section>

      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold text-text">My Results</h2>
          <Link to={ROUTES.TRAINEE_RESULTS}>
            <Button variant="outline" size="sm">View Full Results</Button>
          </Link>
        </div>
        {resultList.length === 0 ? (
          <Card><EmptyState title="No results yet" description="Marked work will appear here." /></Card>
        ) : resultList.slice(0, 5).map((result: any) => (
          <Card key={result._id} className="p-4">
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="font-medium text-text">{result.title}</p>
                <p className="text-xs text-text-muted">{result.course}</p>
              </div>
              <Badge variant={result.passed === false ? 'danger' : 'success'}>
                {result.score != null ? `${result.score}/${result.total}` : 'Marked'}
              </Badge>
            </div>
            {result.feedback && <p className="mt-2 text-sm text-text-muted">{result.feedback}</p>}
          </Card>
        ))}
      </section>
    </div>
  );
}

function AssignmentPanel({ courseId, assignment }: { courseId: string; assignment: any }) {
  const { toast } = useToast();
  const qc = useQueryClient();
  const [content, setContent] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const submission = assignment.submission;
  const attachment = assignment.attachments?.[0];
  const attachmentFilename = typeof attachment === 'string'
    ? decodeURIComponent(attachment.split('/').pop()?.split('?')[0] || 'download')
    : attachment?.filename || 'download';

  const submitMutation = useMutation({
    mutationFn: () => {
      const formData = new FormData();
      formData.append('content', content);
      if (file) formData.append('file', file);
      return request({
        url: `/trainee/work/${courseId}/assignments/${assignment._id}/submit`,
        method: 'POST',
        data: formData,
        headers: { 'Content-Type': 'multipart/form-data' },
      });
    },
    onSuccess: () => {
      toast({ title: 'Assignment submitted', variant: 'success' });
      qc.invalidateQueries({ queryKey: ['trainee-work', courseId] });
      qc.invalidateQueries({ queryKey: ['trainee-results'] });
      setContent('');
      setFile(null);
    },
    onError: (err) => toast({ title: 'Submission failed', message: errorMessage(err), variant: 'danger' }),
  });

  return (
    <Card className="p-5">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h3 className="font-semibold text-text">{assignment.title}</h3>
          <p className="text-sm text-text-muted">{assignment.description || 'No instructions.'}</p>
        </div>
        {submission && <Badge variant={submission.status === 'done' ? 'success' : 'info'}>{submission.status}</Badge>}
      </div>
      {attachment && (
        <Button
          className="mt-3"
          variant="outline"
          size="sm"
          onClick={() => downloadWorkFile({
            courseId,
            type: 'assignment',
            itemId: assignment._id,
            filename: attachmentFilename,
          }).catch((err) => toast({
            title: 'Download failed',
            message: errorMessage(err),
            variant: 'danger',
          }))}
        >
          Download {attachmentFilename}
        </Button>
      )}
      {submission ? (
        <div className="mt-4">
          <p className="text-sm text-text-muted">
            Submitted {new Date(submission.submittedAt).toLocaleString()}
          </p>
          {['marked', 'done'].includes(submission.status) && (
            <Link to={ROUTES.TRAINEE_RESULTS}>
              <Button className="mt-3" variant="outline" size="sm">View Results</Button>
            </Link>
          )}
        </div>
      ) : (
        <div className="mt-4 space-y-3">
          <Textarea value={content} onChange={(event) => setContent(event.target.value)} placeholder="Type your answer" />
          <Input type="file" onChange={(event) => setFile(event.target.files?.[0] || null)} />
          <Button
            variant="primary"
            loading={submitMutation.isPending}
            disabled={!content.trim() && !file}
            onClick={() => submitMutation.mutate()}
          >
            Submit Assignment
          </Button>
        </div>
      )}
    </Card>
  );
}

function QuizPanel({ courseId, quiz }: { courseId: string; quiz: any }) {
  const { toast } = useToast();
  const qc = useQueryClient();
  const [open, setOpen] = useState(false);
  const [answers, setAnswers] = useState<Record<string, string>>({});

  const quizQuery = useQuery({
    queryKey: ['trainee-quiz', courseId, quiz._id],
    queryFn: () => request<{ data: any }>({
      url: `/trainee/work/${courseId}/quizzes/${quiz._id}`,
      method: 'GET',
    }),
    enabled: open,
  });

  const submitMutation = useMutation({
    mutationFn: () => request({
      url: `/trainee/work/${courseId}/quizzes/${quiz._id}/submit`,
      method: 'POST',
      data: {
        answers: Object.entries(answers).map(([questionId, answer]) => ({ questionId, answer })),
      },
    }),
    onSuccess: () => {
      toast({ title: 'Quiz submitted', variant: 'success' });
      qc.invalidateQueries({ queryKey: ['trainee-work', courseId] });
      qc.invalidateQueries({ queryKey: ['trainee-results'] });
      setOpen(false);
      setAnswers({});
    },
    onError: (err) => toast({ title: 'Quiz failed', message: errorMessage(err), variant: 'danger' }),
  });

  const quizData = quizQuery.data?.data;
  const attachment = quiz.attachments?.[0];
  const attachmentFilename = typeof attachment === 'string'
    ? decodeURIComponent(attachment.split('/').pop()?.split('?')[0] || 'download')
    : attachment?.filename || 'download';
  const attemptsRemaining = quiz.maxAttempts > 0
    ? quiz.maxAttempts - quiz.attemptsUsed
    : null;
  const alreadySubmitted = quiz.attemptsUsed > 0;

  return (
    <Card className="p-5">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h3 className="font-semibold text-text">{quiz.title}</h3>
          <p className="text-sm text-text-muted">{quiz.description}</p>
          {!alreadySubmitted && attemptsRemaining !== null && (
            <p className="mt-1 text-xs text-text-muted">{attemptsRemaining} attempts remaining</p>
          )}
        </div>
        <Button
          variant="outline"
          size="sm"
          disabled={alreadySubmitted || attemptsRemaining === 0}
          onClick={() => setOpen(!open)}
        >
          {alreadySubmitted ? 'Submitted' : open ? 'Close' : 'Start Quiz'}
        </Button>
      </div>
      {attachment && (
        <Button
          className="mt-3"
          variant="outline"
          size="sm"
          onClick={() => downloadWorkFile({
            courseId,
            type: 'quiz',
            itemId: quiz._id,
            filename: attachmentFilename,
          }).catch((err) => toast({
            title: 'Download failed',
            message: errorMessage(err),
            variant: 'danger',
          }))}
        >
          Download {attachmentFilename}
        </Button>
      )}
      {alreadySubmitted && (
        <div className="mt-3">
          <p className="text-sm text-text-muted">Quiz submitted. You cannot submit it again.</p>
          <Link to={ROUTES.TRAINEE_RESULTS}>
            <Button className="mt-3" variant="outline" size="sm">View Results</Button>
          </Link>
        </div>
      )}
      {open && !alreadySubmitted && (
        <div className="mt-4 space-y-4">
          {quizQuery.isLoading ? <Spinner /> : quizData?.questions?.map((question: any) => (
            <div key={question._id} className="rounded border border-border p-3">
              <p className="font-medium text-text">{question.text}</p>
              {question.type === 'mcq' ? (
                <div className="mt-2 space-y-2">
                  {question.options.map((option: any) => (
                    <label key={option.label} className="flex items-center gap-2 text-sm text-text">
                      <input
                        type="radio"
                        name={question._id}
                        value={option.label}
                        checked={answers[question._id] === option.label}
                        onChange={(event) => setAnswers({ ...answers, [question._id]: event.target.value })}
                      />
                      {option.label}. {option.text}
                    </label>
                  ))}
                </div>
              ) : (
                <Input
                  className="mt-2"
                  value={answers[question._id] || ''}
                  onChange={(event) => setAnswers({ ...answers, [question._id]: event.target.value })}
                  placeholder="Your answer"
                />
              )}
            </div>
          ))}
          <Button variant="primary" loading={submitMutation.isPending} onClick={() => submitMutation.mutate()}>
            Submit Quiz
          </Button>
        </div>
      )}
    </Card>
  );
}
