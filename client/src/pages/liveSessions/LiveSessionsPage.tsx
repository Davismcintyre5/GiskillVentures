import { useMemo, useState, type FormEvent } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import {
  listLiveSessions,
  listTrainerCourses,
  scheduleLiveSession,
  startLiveSession,
  type LiveSession,
  type LiveSessionDraft,
} from '@/api/liveSessions';
import { Alert, Badge, Button, Card, EmptyState, FormField, Input, Select, Spinner, Textarea } from '@/components/ui';
import Avatar from '@/components/ui/avatar';
import { useToast } from '@/hooks/useToast';
import { errorMessage } from '@/utils/errorMessage';
import { ROUTES } from '@/utils/constants';

type Props = { role: 'trainer' | 'trainee' };

const dateTimeInputValue = (date: Date) => {
  const localDate = new Date(date.getTime() - date.getTimezoneOffset() * 60_000);
  return localDate.toISOString().slice(0, 16);
};

const formatSessionDate = (date: string) =>
  new Intl.DateTimeFormat(undefined, {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(new Date(date));

const getCourseTitle = (session: LiveSession) =>
  typeof session.course === 'string' ? 'Course' : session.course.title;

const getTrainer = (session: LiveSession) =>
  !session.trainer || typeof session.trainer === 'string'
    ? { name: 'Trainer', photoUrl: '' }
    : session.trainer;

export default function LiveSessionsPage({ role }: Props) {
  const isTrainer = role === 'trainer';
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const { toast } = useToast();
  const [formOpen, setFormOpen] = useState(false);
  const [draft, setDraft] = useState<LiveSessionDraft>({
    courseId: '',
    title: '',
    description: '',
    scheduledAt: dateTimeInputValue(new Date(Date.now() + 60 * 60 * 1000)),
    durationMinutes: 60,
  });

  const sessionsQuery = useQuery({
    queryKey: ['live-sessions', role],
    queryFn: () => listLiveSessions(role),
    refetchInterval: 30_000,
  });
  const coursesQuery = useQuery({
    queryKey: ['trainer-live-session-courses'],
    queryFn: listTrainerCourses,
    enabled: isTrainer && formOpen,
  });

  const scheduleMutation = useMutation({
    mutationFn: scheduleLiveSession,
    onSuccess: async (session) => {
      await queryClient.invalidateQueries({ queryKey: ['live-sessions', role] });
      setFormOpen(false);
      setDraft((current) => ({ ...current, title: '', description: '' }));
      toast({
        title: 'Live session scheduled',
        message: 'Enrolled trainees have been notified in the app and by email.',
        variant: 'success',
      });
      navigate(`${ROUTES.TEACHER_LIVE_SESSIONS}/${session._id}`);
    },
    onError: (error) => toast({
      title: 'Could not schedule live session',
      message: errorMessage(error),
      variant: 'danger',
    }),
  });

  const startMutation = useMutation({
    mutationFn: (sessionId: string) => startLiveSession(sessionId),
    onSuccess: async (session) => {
      await queryClient.invalidateQueries({ queryKey: ['live-sessions', role] });
      toast({
        title: 'Session is live',
        message: 'Enrolled trainees have been notified in the app and by email.',
        variant: 'success',
      });
      navigate(`${ROUTES.TEACHER_LIVE_SESSIONS}/${session._id}`);
    },
    onError: (error) => toast({
      title: 'Could not start live session',
      message: errorMessage(error),
      variant: 'danger',
    }),
  });

  const sessions = useMemo(() => {
    const items = sessionsQuery.data || [];
    return [...items].sort((a, b) => {
      if (a.status === 'live' && b.status !== 'live') return -1;
      if (b.status === 'live' && a.status !== 'live') return 1;
      if (a.status === 'ended' && b.status !== 'ended') return 1;
      if (b.status === 'ended' && a.status !== 'ended') return -1;
      return new Date(a.scheduledAt).getTime() - new Date(b.scheduledAt).getTime();
    });
  }, [sessionsQuery.data]);

  const onSchedule = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    scheduleMutation.mutate({
      ...draft,
      scheduledAt: new Date(draft.scheduledAt).toISOString(),
    });
  };

  if (sessionsQuery.isLoading) {
    return <div className="flex justify-center py-16"><Spinner size="lg" /></div>;
  }

  if (sessionsQuery.isError) {
    return <Card className="p-6"><Alert variant="danger" title="Unable to load sessions">{errorMessage(sessionsQuery.error)}</Alert></Card>;
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-text">Live Sessions</h1>
          <p className="mt-1 text-sm text-text-muted">
            {isTrainer
              ? 'Schedule course meetings and connect with your trainees.'
              : 'Join live classes and see your upcoming course meetings.'}
          </p>
        </div>
        {isTrainer && (
          <Button onClick={() => setFormOpen((open) => !open)}>
            {formOpen ? 'Close form' : 'Schedule a session'}
          </Button>
        )}
      </div>

      {isTrainer && formOpen && (
        <Card className="p-6">
          <form onSubmit={onSchedule} className="space-y-5">
            <div>
              <h2 className="text-lg font-semibold text-text">Plan a course meeting</h2>
              <p className="mt-1 text-sm text-text-muted">All active trainees enrolled in the course will be notified.</p>
            </div>
            {coursesQuery.isError && <Alert variant="danger" title="Unable to load your courses">{errorMessage(coursesQuery.error)}</Alert>}
            <div className="grid gap-4 md:grid-cols-2">
              <FormField label="Course" required>
                <Select
                  value={draft.courseId}
                  onChange={(event) => setDraft((current) => ({ ...current, courseId: event.target.value }))}
                  options={(coursesQuery.data || []).map((course) => ({
                    value: course._id,
                    label: course.title,
                  }))}
                  placeholder="Choose a course"
                  required
                />
              </FormField>
              <FormField label="Meeting title" required>
                <Input
                  value={draft.title}
                  onChange={(event) => setDraft((current) => ({ ...current, title: event.target.value }))}
                  maxLength={120}
                  placeholder="e.g. Portfolio review and Q&A"
                  required
                />
              </FormField>
              <FormField label="Date and time" required>
                <Input
                  type="datetime-local"
                  min={dateTimeInputValue(new Date())}
                  value={draft.scheduledAt}
                  onChange={(event) => setDraft((current) => ({ ...current, scheduledAt: event.target.value }))}
                  required
                />
              </FormField>
              <FormField label="Duration">
                <Select
                  value={draft.durationMinutes}
                  onChange={(event) => setDraft((current) => ({ ...current, durationMinutes: Number(event.target.value) }))}
                  options={[30, 45, 60, 90, 120, 180].map((minutes) => ({
                    value: String(minutes),
                    label: `${minutes} minutes`,
                  }))}
                />
              </FormField>
            </div>
            <FormField label="Meeting details">
              <Textarea
                value={draft.description}
                onChange={(event) => setDraft((current) => ({ ...current, description: event.target.value }))}
                maxLength={2000}
                rows={4}
                placeholder="Add an agenda, preparation instructions, or materials to bring."
              />
            </FormField>
            <div className="flex justify-end">
              <Button type="submit" loading={scheduleMutation.isPending} disabled={!coursesQuery.data?.length}>
                Schedule and notify trainees
              </Button>
            </div>
          </form>
        </Card>
      )}

      {sessions.length === 0 ? (
        <Card className="p-6">
          <EmptyState
            title={isTrainer ? 'No sessions scheduled yet' : 'No course meetings yet'}
            description={isTrainer
              ? 'Schedule a live meeting to let your trainees know when to join.'
              : 'Your trainer’s upcoming course meetings will appear here.'}
            action={isTrainer ? <Button onClick={() => setFormOpen(true)}>Schedule a session</Button> : undefined}
          />
        </Card>
      ) : (
        <div className="grid gap-4 lg:grid-cols-2">
          {sessions.map((session) => {
            const trainer = getTrainer(session);
            const status = session.status || 'scheduled';
            return (
              <Card key={session._id} className="overflow-hidden">
                <div className={`h-1 ${status === 'live' ? 'bg-danger' : 'bg-primary'}`} />
                <div className="space-y-4 p-5">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-xs font-semibold uppercase tracking-wide text-text-muted">{getCourseTitle(session)}</p>
                      <h2 className="mt-1 text-lg font-semibold text-text">{session.title}</h2>
                    </div>
                    <Badge variant={status === 'live' ? 'danger' : status === 'scheduled' ? 'info' : 'default'}>
                      {status === 'live' ? 'Live now' : status}
                    </Badge>
                  </div>

                  <div className="flex flex-wrap gap-x-5 gap-y-2 text-sm text-text-muted">
                    <span>{formatSessionDate(session.scheduledAt)}</span>
                    <span>{session.durationMinutes} min</span>
                    <span>{session.expectedParticipants ?? 1} expected participants</span>
                  </div>

                  {session.description && (
                    <p className="whitespace-pre-wrap text-sm text-text-muted">{session.description}</p>
                  )}

                  {!isTrainer && (
                    <div className="flex items-center gap-2 border-t border-border pt-3">
                      <Avatar src={trainer.photoUrl} name={trainer.name} size="sm" />
                      <span className="text-sm text-text-muted">Trainer: <strong className="font-medium text-text">{trainer.name}</strong></span>
                    </div>
                  )}

                  <div className="flex flex-wrap justify-end gap-2 border-t border-border pt-3">
                    {isTrainer && status === 'scheduled' && (
                      <Button
                        loading={startMutation.isPending && startMutation.variables === session._id}
                        onClick={() => startMutation.mutate(session._id)}
                      >
                        Start meeting &amp; notify trainees
                      </Button>
                    )}
                    {status === 'live' && (
                      <Button
                        onClick={() => navigate(`${isTrainer ? ROUTES.TEACHER_LIVE_SESSIONS : ROUTES.TRAINEE_LIVE_SESSIONS}/${session._id}`)}
                      >
                        Join live session
                      </Button>
                    )}
                    {status === 'scheduled' && !isTrainer && (
                      <Button variant="outline" disabled>
                        Waiting for trainer
                      </Button>
                    )}
                    <Button
                      variant="outline"
                      onClick={() => navigate(`${isTrainer ? ROUTES.TEACHER_LIVE_SESSIONS : ROUTES.TRAINEE_LIVE_SESSIONS}/${session._id}`)}
                    >
                      Details
                    </Button>
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
