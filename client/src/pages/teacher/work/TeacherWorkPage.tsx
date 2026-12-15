import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api, request } from '@/api/axios';
import { useToast } from '@/hooks/useToast';
import { errorMessage } from '@/utils/errorMessage';
import { downloadBlob } from '@/utils/download';
import {
  Alert,
  Badge,
  Button,
  Card,
  EmptyState,
  Input,
  Select,
  Spinner,
  Textarea,
  Modal,
} from '@/components/ui';

interface QuizOption {
  label: string;
  text: string;
  isCorrect: boolean;
}

interface QuizQuestion {
  id: string;
  type: 'mcq' | 'short_answer';
  text: string;
  options: QuizOption[];
  correctAnswer: string;
  points: number;
}

const createQuestion = (): QuizQuestion => ({
  id: `${Date.now()}-${Math.random()}`,
  type: 'mcq',
  text: '',
  options: [
    { label: 'A', text: '', isCorrect: true },
    { label: 'B', text: '', isCorrect: false },
  ],
  correctAnswer: '',
  points: 1,
});

export default function TeacherWorkPage() {
  const [courseId, setCourseId] = useState('');
  const [tab, setTab] = useState<'assignments' | 'quizzes'>('assignments');
  const { data: courses, isLoading } = useQuery({
    queryKey: ['teacher-courses'],
    queryFn: () => request<{ data: any[] }>({ url: '/teacher/courses', method: 'GET' }),
  });

  if (isLoading) return <div className="p-12 flex justify-center"><Spinner size="lg" /></div>;
  const courseList = courses?.data || [];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-text">Assignments & Quizzes</h1>
        <p className="mt-1 text-sm text-text-muted">
          Upload work for a course, review submissions, and update their status.
        </p>
      </div>

      {courseList.length === 0 ? (
        <Card><EmptyState title="No courses" description="You have no courses assigned." /></Card>
      ) : (
        <>
          <Card className="p-5">
            <label className="mb-1 block text-sm font-medium text-text">Course</label>
            <Select
              value={courseId}
              options={courseList.map((course) => ({ value: course._id, label: course.title }))}
              placeholder="Select a course"
              onChange={(event) => setCourseId(event.target.value)}
            />
          </Card>

          {courseId && (
            <>
              <div className="flex gap-2">
                <Button variant={tab === 'assignments' ? 'primary' : 'outline'} onClick={() => setTab('assignments')}>
                  Assignments
                </Button>
                <Button variant={tab === 'quizzes' ? 'primary' : 'outline'} onClick={() => setTab('quizzes')}>
                  Quizzes
                </Button>
              </div>
              {tab === 'assignments'
                ? <AssignmentsPanel courseId={courseId} />
                : <QuizzesPanel courseId={courseId} />}
            </>
          )}
        </>
      )}
    </div>
  );
}

function AssignmentsPanel({ courseId }: { courseId: string }) {
  const { toast } = useToast();
  const qc = useQueryClient();
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [maxScore, setMaxScore] = useState('100');
  const [file, setFile] = useState<File | null>(null);
  const [selectedAssignmentId, setSelectedAssignmentId] = useState('');
  const [performanceAssignmentId, setPerformanceAssignmentId] = useState('');
  const [deleteAssignment, setDeleteAssignment] = useState<any>(null);

  const { data, isLoading } = useQuery({
    queryKey: ['teacher-work-assignments', courseId],
    queryFn: () => request<{ data: any[] }>({
      url: `/teacher/work/${courseId}/assignments`,
      method: 'GET',
    }),
  });

  const createMutation = useMutation({
    mutationFn: async () => {
      let attachments: { url: string; filename: string }[] = [];
      if (file) {
        const formData = new FormData();
        formData.append('file', file);
        const upload = await request<{ data: { url: string; filename: string } }>({
          url: '/teacher/work/upload',
          method: 'POST',
          data: formData,
          headers: { 'Content-Type': 'multipart/form-data' },
        });

        attachments = [upload.data];
      }
      return request({
        url: `/teacher/work/${courseId}/assignments`,
        method: 'POST',
        data: { title, description, maxScore, attachments },
      });
    },
    onSuccess: () => {
      toast({ title: 'Assignment uploaded', variant: 'success' });
      qc.invalidateQueries({ queryKey: ['teacher-work-assignments', courseId] });
      setTitle('');
      setDescription('');
      setFile(null);
    },
    onError: (err) => toast({ title: 'Upload failed', message: errorMessage(err), variant: 'danger' }),
  });

  const deleteMutation = useMutation({
    mutationFn: (assignmentId: string) => request({
      url: `/teacher/work/${courseId}/assignments/${assignmentId}`,
      method: 'DELETE',
    }),
    onSuccess: () => {
      toast({ title: 'Assignment deleted', variant: 'success' });
      qc.invalidateQueries({ queryKey: ['teacher-work-assignments', courseId] });
      setDeleteAssignment(null);
    },
    onError: (err) => toast({
      title: 'Delete failed',
      message: errorMessage(err),
      variant: 'danger',
    }),
  });

  const assignments = data?.data || [];

  return (
    <div className="space-y-4">
      <Card className="p-5">
        <h2 className="text-lg font-semibold text-text">Upload Assignment</h2>
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          <Input value={title} onChange={(event) => setTitle(event.target.value)} placeholder="Assignment title" />
          <Input value={maxScore} onChange={(event) => setMaxScore(event.target.value)} placeholder="Maximum score" type="number" />
          <Textarea
            className="sm:col-span-2"
            value={description}
            onChange={(event) => setDescription(event.target.value)}
            placeholder="Instructions (typed text)"
          />
          <Input
            className="sm:col-span-2"
            type="file"
            onChange={(event) => setFile(event.target.files?.[0] || null)}
          />
        </div>
        <Button
          className="mt-4"
          variant="primary"
          loading={createMutation.isPending}
          disabled={!title.trim()}
          onClick={() => createMutation.mutate()}
        >
          Upload Assignment
        </Button>
      </Card>

      {isLoading ? <Spinner /> : assignments.length === 0 ? (
        <Card><EmptyState title="No assignments" description="Upload the first assignment." /></Card>
      ) : (
        assignments.map((assignment) => (
          <Card key={assignment._id} className="p-5">
            <div className="flex items-center justify-between gap-3">
              <div>
                <h3 className="font-semibold text-text">{assignment.title}</h3>
                <p className="text-sm text-text-muted">{assignment.description || 'No instructions.'}</p>
              </div>
              <div className="flex flex-wrap justify-end gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setPerformanceAssignmentId(
                    performanceAssignmentId === assignment._id ? '' : assignment._id
                  )}
                >
                  {performanceAssignmentId === assignment._id ? 'Hide performance' : 'View performance'}
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setSelectedAssignmentId(
                    selectedAssignmentId === assignment._id ? '' : assignment._id
                  )}
                >
                  {selectedAssignmentId === assignment._id ? 'Hide submissions' : 'View submissions'}
                </Button>
                <Button
                  variant="danger"
                  size="sm"
                  onClick={() => setDeleteAssignment(assignment)}
                >
                  Delete
                </Button>
              </div>
            </div>
            {performanceAssignmentId === assignment._id && (
              <PerformancePanel
                courseId={courseId}
                itemId={assignment._id}
                type="assignment"
              />
            )}
            {selectedAssignmentId === assignment._id && (
              <SubmissionsPanel
                courseId={courseId}
                assignmentId={assignment._id}
                maxScore={assignment.maxScore || 100}
              />
            )}
          </Card>
        ))
      )}

      <Modal
        open={!!deleteAssignment}
        onClose={() => setDeleteAssignment(null)}
        title="Delete Assignment"
      >
        <Alert variant="danger" title="Delete this assignment?">
          This removes the assignment and all trainee submissions. This cannot be undone.
        </Alert>
        <div className="mt-4 flex justify-end gap-2">
          <Button variant="ghost" onClick={() => setDeleteAssignment(null)}>Cancel</Button>
          <Button
            variant="danger"
            loading={deleteMutation.isPending}
            onClick={() => deleteMutation.mutate(deleteAssignment._id)}
          >
            Delete
          </Button>
        </div>
      </Modal>
    </div>
  );
}

function SubmissionsPanel({
  courseId,
  assignmentId,
  maxScore,
}: {
  courseId: string;
  assignmentId: string;
  maxScore: number;
}) {
  const { toast } = useToast();
  const qc = useQueryClient();
  const [score, setScore] = useState<Record<string, string>>({});
  const [feedback, setFeedback] = useState<Record<string, string>>({});

  const { data, isLoading } = useQuery({
    queryKey: ['teacher-submissions', courseId, assignmentId],
    queryFn: () => request<{ data: any[] }>({
      url: `/teacher/work/${courseId}/assignments/${assignmentId}/submissions`,
      method: 'GET',
    }),
  });

  const updateMutation = useMutation({
    mutationFn: ({ submissionId, status }: { submissionId: string; status: string }) =>
      request({
        url: `/teacher/work/${courseId}/submissions/${submissionId}`,
        method: 'PATCH',
        data: {
          status,
          score: score[submissionId],
          feedback: feedback[submissionId],
        },
      }),
    onSuccess: () => {
      toast({ title: 'Submission updated', variant: 'success' });
      qc.invalidateQueries({ queryKey: ['teacher-submissions', courseId, assignmentId] });
    },
    onError: (err) => toast({ title: 'Update failed', message: errorMessage(err), variant: 'danger' }),
  });

  const downloadMutation = useMutation({
    mutationFn: async ({
      submissionId,
      filename,
    }: {
      submissionId: string;
      filename: string;
    }) => {
      const response = await api.get(
        `/teacher/work/${courseId}/submissions/${submissionId}/download`,
        { responseType: 'blob' }
      );
      downloadBlob(response.data, filename);
    },
    onError: (err) => toast({
      title: 'Download failed',
      message: errorMessage(err),
      variant: 'danger',
    }),
  });

  if (isLoading) return <Spinner />;
  const submissions = data?.data || [];
  if (submissions.length === 0) return <p className="mt-4 text-sm text-text-muted">No submissions yet.</p>;

  return (
    <div className="mt-4 space-y-3">
      {submissions.map((submission) => (
        <div key={submission._id} className="rounded border border-border p-3">
          <div className="flex items-center justify-between gap-3">
            <p className="font-medium text-text">{submission.trainee?.name}</p>
            <Badge variant={submission.status === 'done' ? 'success' : 'info'}>{submission.status}</Badge>
          </div>
          {submission.content && <p className="mt-2 text-sm text-text">{submission.content}</p>}
          {submission.attachments?.[0] && (
            <Button
              className="mt-2"
              variant="outline"
              size="sm"
              loading={downloadMutation.isPending}
              onClick={() => {
                const attachment = submission.attachments[0];
                const filename = typeof attachment === 'string'
                  ? decodeURIComponent(attachment.split('/').pop()?.split('?')[0] || 'download')
                  : (attachment.filename || 'download');
                downloadMutation.mutate({ submissionId: submission._id, filename });
              }}
            >
              Download {typeof submission.attachments[0] === 'string'
                ? decodeURIComponent(
                  submission.attachments[0].split('/').pop()?.split('?')[0] || 'download'
                )
                : (submission.attachments[0].filename || 'download')}
            </Button>
          )}
          <div className="mt-3 grid gap-2 sm:grid-cols-2">
            <Input
              type="number"
              min={0}
              max={maxScore}
              placeholder={`Score (out of ${maxScore})`}
              value={score[submission._id] ?? submission.score ?? ''}
              onChange={(event) => setScore({ ...score, [submission._id]: event.target.value })}
            />
            <Input
              placeholder="Feedback"
              value={feedback[submission._id] ?? submission.feedback ?? ''}
              onChange={(event) => setFeedback({ ...feedback, [submission._id]: event.target.value })}
            />
          </div>
          {submission.score != null && (
            <p className="mt-2 text-sm font-medium text-text">
              Score: {submission.score}/{submission.totalScore ?? maxScore}
            </p>
          )}
          <div className="mt-3 flex flex-wrap gap-2">
            {submission.status === 'submitted' && (
              <Button size="sm" onClick={() => updateMutation.mutate({ submissionId: submission._id, status: 'received' })}>
                Mark Received
              </Button>
            )}
            {submission.status === 'received' && (
              <Button size="sm" onClick={() => updateMutation.mutate({ submissionId: submission._id, status: 'marked' })}>
                Marked
              </Button>
            )}
            {submission.status === 'marked' && (
              <Button size="sm" onClick={() => updateMutation.mutate({ submissionId: submission._id, status: 'done' })}>
                Done
              </Button>
            )}
          </div>
        </div>
      ))}
    </div>
  );
}

function QuizzesPanel({ courseId }: { courseId: string }) {
  const { toast } = useToast();
  const qc = useQueryClient();
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [questions, setQuestions] = useState<QuizQuestion[]>([]);
  const [file, setFile] = useState<File | null>(null);
  const [error, setError] = useState('');
  const [performanceQuizId, setPerformanceQuizId] = useState('');
  const [deleteQuiz, setDeleteQuiz] = useState<any>(null);

  const { data, isLoading } = useQuery({
    queryKey: ['teacher-work-quizzes', courseId],
    queryFn: () => request<{ data: any[] }>({
      url: `/teacher/work/${courseId}/quizzes`,
      method: 'GET',
    }),
  });

  const createMutation = useMutation({
    mutationFn: async () => {
      for (const question of questions) {
        if (!question.text.trim()) throw new Error('Enter text for every question');
        if (question.type === 'mcq') {
          if (question.options.length < 2 || question.options.some((option) => !option.text.trim())) {
            throw new Error('MCQ questions need at least two answer options');
          }
          if (question.options.filter((option) => option.isCorrect).length !== 1) {
            throw new Error('Select one correct answer for every MCQ');
          }
        } else if (!question.correctAnswer.trim()) {
          throw new Error('Enter the correct answer for every short-answer question');
        }
      }

      let attachments: { url: string; filename: string }[] = [];
      if (file) {
        const formData = new FormData();
        formData.append('file', file);
        const upload = await request<{ data: { url: string; filename: string } }>({
          url: '/teacher/work/upload',
          method: 'POST',
          data: formData,
          headers: { 'Content-Type': 'multipart/form-data' },
        });

        attachments = [upload.data];
      }
      return request({
        url: `/teacher/work/${courseId}/quizzes`,
        method: 'POST',
        data: {
          title,
          description,
          questions: questions.map(({ id: _id, ...question }) => question),
          attachments,
        },
      });

    },
    onSuccess: () => {
      toast({ title: 'Quiz uploaded', variant: 'success' });
      qc.invalidateQueries({ queryKey: ['teacher-work-quizzes', courseId] });
      setTitle('');
      setDescription('');
      setFile(null);
      setError('');
    },
    onError: (err) => {
      setError(errorMessage(err));
      toast({ title: 'Upload failed', message: errorMessage(err), variant: 'danger' });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (quizId: string) => request({
      url: `/teacher/work/${courseId}/quizzes/${quizId}`,
      method: 'DELETE',
    }),
    onSuccess: () => {
      toast({ title: 'Quiz deleted', variant: 'success' });
      qc.invalidateQueries({ queryKey: ['teacher-work-quizzes', courseId] });
      setDeleteQuiz(null);
    },
    onError: (err) => toast({
      title: 'Delete failed',
      message: errorMessage(err),
      variant: 'danger',
    }),
  });

  const quizzes = data?.data || [];

  const updateQuestion = (index: number, patch: Partial<QuizQuestion>) => {
    setQuestions((current) => current.map((question, i) =>
      i === index ? { ...question, ...patch } : question
    ));
  };

  const updateOption = (questionIndex: number, optionIndex: number, patch: Partial<QuizOption>) => {
    setQuestions((current) => current.map((question, i) => {
      if (i !== questionIndex) return question;
      return {
        ...question,
        options: question.options.map((option, j) =>
          j === optionIndex ? { ...option, ...patch } : option
        ),
      };
    }));
  };

  const setCorrectOption = (questionIndex: number, optionIndex: number) => {
    setQuestions((current) => current.map((question, i) => {
      if (i !== questionIndex) return question;
      return {
        ...question,
        options: question.options.map((option, j) => ({
          ...option,
          isCorrect: j === optionIndex,
        })),
      };
    }));
  };

  return (
    <div className="space-y-4">
      <Card className="p-5">
        <h2 className="text-lg font-semibold text-text">Upload Quiz</h2>
        <div className="mt-4 space-y-3">
          <Input value={title} onChange={(event) => setTitle(event.target.value)} placeholder="Quiz title" />
          <Textarea value={description} onChange={(event) => setDescription(event.target.value)} placeholder="Quiz instructions" />
          <div className="space-y-3">
            {questions.map((question, questionIndex) => (
              <Card key={question.id} className="p-4">
                <div className="flex items-center justify-between gap-3">
                  <p className="font-medium text-text">Question {questionIndex + 1}</p>
                  <Button
                    variant="danger"
                    size="sm"
                    onClick={() => setQuestions((current) =>
                      current.filter((_, index) => index !== questionIndex)
                    )}
                  >
                    Remove
                  </Button>
                </div>
                <div className="mt-3 grid gap-3 sm:grid-cols-[minmax(0,1fr)_180px_100px]">
                  <Select
                    value={question.type}
                    options={[
                      { value: 'mcq', label: 'Multiple choice' },
                      { value: 'short_answer', label: 'Short answer' },
                    ]}
                    onChange={(event) => updateQuestion(questionIndex, {
                      type: event.target.value as QuizQuestion['type'],
                      options: event.target.value === 'mcq'
                        ? (question.options.length > 0 ? question.options : [
                          { label: 'A', text: '', isCorrect: true },
                          { label: 'B', text: '', isCorrect: false },
                        ])
                        : [],
                    })}
                  />
                  <Input
                    type="number"
                    min={1}
                    value={question.points}
                    onChange={(event) => updateQuestion(questionIndex, {
                      points: Number(event.target.value) || 1,
                    })}
                    placeholder="Points"
                  />
                </div>
                <Textarea
                  className="mt-3"
                  value={question.text}
                  onChange={(event) => updateQuestion(questionIndex, { text: event.target.value })}
                  placeholder="Question text"
                />

                {question.type === 'mcq' ? (
                  <div className="mt-3 space-y-2">
                    {question.options.map((option, optionIndex) => (
                      <div key={option.label} className="flex items-center gap-2">
                        <input
                          type="radio"
                          name={`correct-${question.id}`}
                          checked={option.isCorrect}
                          onChange={() => setCorrectOption(questionIndex, optionIndex)}
                        />
                        <span className="w-5 text-sm font-medium text-text">{option.label}</span>
                        <Input
                          value={option.text}
                          onChange={(event) => updateOption(
                            questionIndex,
                            optionIndex,
                            { text: event.target.value }
                          )}
                          placeholder={`Option ${option.label}`}
                        />
                      </div>
                    ))}
                    <Button
                      variant="outline"
                      size="sm"
                      disabled={question.options.length >= 6}
                      onClick={() => updateQuestion(questionIndex, {
                        options: [
                          ...question.options,
                          {
                            label: String.fromCharCode(65 + question.options.length),
                            text: '',
                            isCorrect: false,
                          },
                        ],
                      })}
                    >
                      Add Option
                    </Button>
                  </div>
                ) : (
                  <Input
                    className="mt-3"
                    value={question.correctAnswer}
                    onChange={(event) => updateQuestion(questionIndex, {
                      correctAnswer: event.target.value,
                    })}
                    placeholder="Correct answer"
                  />
                )}
              </Card>
            ))}
            <Button
              variant="outline"
              onClick={() => setQuestions((current) => [...current, createQuestion()])}
            >
              Add Question
            </Button>
          </div>
          <Input
            type="file"
            onChange={(event) => setFile(event.target.files?.[0] || null)}
          />
          {error && <Alert variant="danger">{error}</Alert>}
          <Button
            variant="primary"
            loading={createMutation.isPending}
            disabled={!title.trim() || (!file && questions.length === 0)}
            onClick={() => createMutation.mutate()}
          >
            Upload Quiz
          </Button>
        </div>
      </Card>
      {isLoading ? <Spinner /> : quizzes.length === 0 ? (
        <Card><EmptyState title="No quizzes" description="Upload the first quiz." /></Card>
      ) : quizzes.map((quiz) => (
        <Card key={quiz._id} className="p-5">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h3 className="font-semibold text-text">{quiz.title}</h3>
              <p className="text-sm text-text-muted">{quiz.description}</p>
              <p className="mt-2 text-xs text-text-muted">{quiz.questions?.length || 0} questions</p>
            </div>
            <div className="flex flex-wrap justify-end gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setPerformanceQuizId(
                  performanceQuizId === quiz._id ? '' : quiz._id
                )}
              >
                {performanceQuizId === quiz._id ? 'Hide performance' : 'View performance'}
              </Button>
              <Button
                variant="danger"
                size="sm"
                onClick={() => setDeleteQuiz(quiz)}
              >
                Delete
              </Button>
            </div>
          </div>
          {performanceQuizId === quiz._id && (
            <PerformancePanel
              courseId={courseId}
              itemId={quiz._id}
              type="quiz"
            />
          )}
        </Card>
      ))}

      <Modal open={!!deleteQuiz} onClose={() => setDeleteQuiz(null)} title="Delete Quiz">
        <Alert variant="danger" title="Delete this quiz?">
          This removes the quiz and all trainee attempts. This cannot be undone.
        </Alert>
        <div className="mt-4 flex justify-end gap-2">
          <Button variant="ghost" onClick={() => setDeleteQuiz(null)}>Cancel</Button>
          <Button
            variant="danger"
            loading={deleteMutation.isPending}
            onClick={() => deleteMutation.mutate(deleteQuiz._id)}
          >
            Delete
          </Button>
        </div>
      </Modal>
    </div>
  );
}

function PerformancePanel({
  courseId,
  itemId,
  type,
}: {
  courseId: string;
  itemId: string;
  type: 'assignment' | 'quiz';
}) {
  const { data, isLoading, isError, error } = useQuery({
    queryKey: ['teacher-work-performance', courseId, type, itemId],
    queryFn: () => request<{ data: any }>({
      url: `/teacher/work/${courseId}/${type === 'assignment' ? 'assignments' : 'quizzes'}/${itemId}/performance`,
      method: 'GET',
    }),
  });

  if (isLoading) return <div className="mt-4 flex justify-center"><Spinner /></div>;
  if (isError) {
    return (
      <Alert variant="danger" title="Could not load performance">
        {error instanceof Error ? error.message : 'Failed to load performance'}
      </Alert>
    );
  }

  const performance = data?.data;
  const trainees = performance?.trainees || [];

  return (
    <div className="mt-4 space-y-3">
      <Card className="p-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-sm font-medium text-text-muted">Trainees completed</p>
            <p className="mt-1 text-2xl font-bold text-text">
              {performance?.completedCount || 0} / {performance?.totalTrainees || 0}
            </p>
          </div>
          <Badge variant={performance?.percent >= 100 ? 'success' : 'info'}>
            {performance?.percent || 0}% completed
          </Badge>
        </div>
      </Card>

      {trainees.length === 0 ? (
        <p className="text-sm text-text-muted">No trainees are enrolled in this course.</p>
      ) : (
        <div className="overflow-x-auto rounded border border-border">
          <table className="w-full min-w-[650px] text-left text-sm">
            <thead className="bg-surface-muted">
              <tr>
                <th className="px-4 py-3 font-medium text-text-muted">Trainee</th>
                <th className="px-4 py-3 font-medium text-text-muted">Completed</th>
                {type === 'assignment' ? (
                  <>
                    <th className="px-4 py-3 font-medium text-text-muted">Status</th>
                    <th className="px-4 py-3 font-medium text-text-muted text-right">Score</th>
                  </>
                ) : (
                  <>
                    <th className="px-4 py-3 font-medium text-text-muted text-right">Score</th>
                    <th className="px-4 py-3 font-medium text-text-muted">Result</th>
                  </>
                )}
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {trainees.map((trainee: any) => (
                <tr key={trainee.traineeId}>
                  <td className="px-4 py-3">
                    <p className="font-medium text-text">{trainee.name}</p>
                    <p className="text-xs text-text-muted">{trainee.admissionNumber}</p>
                  </td>
                  <td className="px-4 py-3">
                    <Badge variant={trainee.completed ? 'success' : 'default'}>
                      {trainee.completed ? 'Yes' : 'No'}
                    </Badge>
                  </td>
                  {type === 'assignment' ? (
                    <>
                      <td className="px-4 py-3 capitalize">{trainee.status}</td>
                      <td className="px-4 py-3 text-right">
                        {trainee.score != null ? `${trainee.score}/${trainee.totalScore}` : '—'}
                      </td>
                    </>
                  ) : (
                    <>
                      <td className="px-4 py-3 text-right">
                        {trainee.scorePercent != null
                          ? `${trainee.scorePoints}/${trainee.totalPoints} (${trainee.scorePercent}%)`
                          : '—'}
                      </td>
                      <td className="px-4 py-3">
                        {trainee.passed === true && <Badge variant="success">Passed</Badge>}
                        {trainee.passed === false && <Badge variant="danger">Failed</Badge>}
                        {trainee.passed === null && <span className="text-text-muted">—</span>}
                      </td>
                    </>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
