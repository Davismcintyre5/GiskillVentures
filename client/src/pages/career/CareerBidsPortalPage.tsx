import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { getMyCareerBids, submitMyCareerBidWork } from '@/api/career';
import { Alert, Badge, Button, Card, EmptyState, FormField, Input, Spinner, Textarea } from '@/components/ui';
import { errorMessage } from '@/utils/errorMessage';
import { QUERY_KEYS, ROUTES } from '@/utils/constants';
import { Link } from 'react-router-dom';
import { scheduleCareerLiveSession } from '@/api/liveSessions';
import type { CareerBid } from '@/types/career';

const MAX_FILES = 10;
const MAX_FILE_SIZE = 25 * 1024 * 1024;

const statusVariant = (status: string) => {
  if (status === 'awarded') return 'success';
  if (status === 'not_selected') return 'danger';
  if (status === 'shortlisted') return 'info';
  return 'warning';
};

const formatKes = (amount: number) => new Intl.NumberFormat('en-KE', {
  style: 'currency',
  currency: 'KES',
  maximumFractionDigits: 0,
}).format(amount);

const safeExternalUrl = (value: string) => {
  try {
    const url = new URL(value);
    return ['http:', 'https:'].includes(url.protocol) ? url.href : null;
  } catch {
    return null;
  }
};

function AwardedSubmission({ bid }: { bid: CareerBid }) {
  const queryClient = useQueryClient();
  const [message, setMessage] = useState('');
  const [url, setUrl] = useState('');
  const [totalHours, setTotalHours] = useState('');
  const [files, setFiles] = useState<File[]>([]);
  const [errorText, setErrorText] = useState('');
  const [sessionErrorText, setSessionErrorText] = useState('');
  const [sessionOpen, setSessionOpen] = useState(false);
  const [sessionTitle, setSessionTitle] = useState('');
  const [sessionDescription, setSessionDescription] = useState('');
  const [scheduledAt, setScheduledAt] = useState('');
  const [durationMinutes, setDurationMinutes] = useState(60);
  const submissionMutation = useMutation({
    mutationFn: () => submitMyCareerBidWork(bid._id, {
      totalHours: Number(totalHours),
      message,
      url,
      attachments: files,
    }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: QUERY_KEYS.CAREER_BIDS_LIST });
      setMessage('');
      setUrl('');
      setTotalHours('');
      setFiles([]);
      setErrorText('');
    },
    onError: (error: unknown) => setErrorText(errorMessage(error)),
  });
  const sessionMutation = useMutation({
    mutationFn: () => scheduleCareerLiveSession({
      bidId: bid._id,
      title: sessionTitle,
      description: sessionDescription,
      scheduledAt: new Date(scheduledAt).toISOString(),
      durationMinutes,
    }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: QUERY_KEYS.CAREER_BIDS_LIST });
      setSessionOpen(false);
      setSessionTitle('');
      setSessionDescription('');
      setScheduledAt('');
      setDurationMinutes(60);
      setErrorText('');
      setSessionErrorText('');
    },
    onError: (error: unknown) => setSessionErrorText(errorMessage(error)),
  });

  const request = bid.serviceRequest;
  if (!request) return null;
  const requestUrl = request.requestUrl ? safeExternalUrl(request.requestUrl) : null;
  const requestAttachments = (request.requestAttachments || [])
    .map((file) => ({ ...file, url: safeExternalUrl(file.url) }))
    .filter((file): file is { url: string; filename: string } => Boolean(file.url));

  return (
    <div className="space-y-4 border-t border-border pt-4">
      <div>
        <h3 className="font-semibold text-text">Awarded job details</h3>
        {request.contact && (
          <div className="mt-3 rounded border border-border p-3">
            <p className="text-xs font-semibold uppercase text-text-muted">Customer contact</p>
            <p className="mt-1 text-sm text-text">{request.contact.name}</p>
            <a className="block text-sm text-accent underline" href={`mailto:${request.contact.email}`}>
              {request.contact.email}
            </a>
            {request.contact.phone && (
              <a className="block text-sm text-accent underline" href={`tel:${request.contact.phone}`}>
                {request.contact.phone}
              </a>
            )}
            <p className="text-sm text-text-muted">{request.contact.country}</p>
          </div>
        )}
        <p className="mt-2 whitespace-pre-line text-sm text-text-muted">
          {request.details || 'No additional details were provided.'}
        </p>
        {requestUrl && (
          <a className="mt-2 block break-all text-sm text-accent underline" href={requestUrl} target="_blank" rel="noreferrer">
            Open job link
          </a>
        )}
        {requestAttachments.map((file) => (
          <a key={file.url} className="mt-2 block break-all text-sm text-accent underline" href={file.url} target="_blank" rel="noreferrer">
            Download {file.filename}
          </a>
        ))}
      </div>

      {bid.allowCareerLiveSessions && (
        <div className="flex flex-wrap gap-2">
          {bid.liveSession ? (
          <>
            <p className="w-full text-sm text-text-muted">
              Scheduled {new Date(bid.liveSession.scheduledAt).toLocaleString()} for {bid.liveSession.durationMinutes} minutes.
            </p>
            <Link to={ROUTES.CAREER_LIVE_SESSION(bid.liveSession._id)}>
              <Button type="button" variant="outline">
                Open live session with customer
              </Button>
            </Link>
          </>
          ) : (
            <Button type="button" variant="outline" onClick={() => setSessionOpen(true)}>
              Schedule live session with customer
            </Button>
          )}
        </div>
      )}

      {bid.submission ? (
        <div className="rounded border border-border p-4">
          <p className="font-medium text-success">Work submitted to admin</p>
          <p className="mt-1 text-xs text-text-muted">
            Submitted {new Date(bid.submission.submittedAt).toLocaleString()}
          </p>
          {bid.submission.message && <p className="mt-2 whitespace-pre-line text-sm text-text-muted">{bid.submission.message}</p>}
          <p className="mt-2 text-sm text-text-muted">
            Total hours spent: {bid.submission.totalHours}
          </p>
          {bid.submission.url && (
            <a className="mt-2 block break-all text-sm text-accent underline" href={safeExternalUrl(bid.submission.url) || '#'} target="_blank" rel="noreferrer">
              Open submitted link
            </a>
          )}
          {bid.submission.attachments.map((file) => (
            <a key={file.url} className="mt-2 block break-all text-sm text-accent underline" href={safeExternalUrl(file.url) || '#'} target="_blank" rel="noreferrer">
              Download {file.filename}
            </a>
          ))}
        </div>
      ) : (
        <form
          className="space-y-3"
          onSubmit={(event) => {
            event.preventDefault();
            setErrorText('');
            submissionMutation.mutate();
          }}
        >
          <h3 className="font-semibold text-text">Submit completed work to admin</h3>
          <FormField label="Total hours spent" required>
            <Input
              required
              type="number"
              min="0"
              max="10000"
              step="0.25"
              value={totalHours}
              onChange={(event) => setTotalHours(event.target.value)}
              placeholder="e.g. 4.5"
            />
          </FormField>
          <FormField label="Work summary">
            <Textarea
              maxLength={4000}
              value={message}
              onChange={(event) => setMessage(event.target.value)}
              placeholder="Describe the completed work"
            />
          </FormField>
          <FormField label="Submission link">
            <Input type="url" value={url} onChange={(event) => setUrl(event.target.value)} placeholder="https://" />
          </FormField>
          <FormField label="Attach files (optional; up to 10 files, 25 MB each)">
            <input
              className="block w-full text-sm text-text"
              type="file"
              multiple
              onChange={(event) => {
                const selected = Array.from(event.currentTarget.files || []);
                if (selected.length > MAX_FILES) {
                  setErrorText(`Choose no more than ${MAX_FILES} files.`);
                  event.currentTarget.value = '';
                  return;
                }
                const oversized = selected.find((file) => file.size > MAX_FILE_SIZE);
                if (oversized) {
                  setErrorText(`${oversized.name} exceeds the 25 MB file limit.`);
                  event.currentTarget.value = '';
                  return;
                }
                setFiles(selected);
                setErrorText('');
              }}
            />
          </FormField>
          {files.map((file) => <p key={`${file.name}-${file.lastModified}`} className="text-xs text-text-muted">{file.name}</p>)}
          {errorText && <Alert variant="danger" title="Work could not be submitted">{errorText}</Alert>}
          <Button type="submit" loading={submissionMutation.isPending}>Submit to admin</Button>
        </form>
      )}
      {sessionOpen && (
        <form
          className="space-y-3 rounded border border-border p-4"
          onSubmit={(event) => {
            event.preventDefault();
            setSessionErrorText('');
            sessionMutation.mutate();
          }}
        >
          <h4 className="font-semibold text-text">Schedule live session</h4>
          <FormField label="Session title" required>
            <Input required value={sessionTitle} onChange={(event) => setSessionTitle(event.target.value)} />
          </FormField>
          <FormField label="Date and time" required>
            <Input
              required
              type="datetime-local"
              value={scheduledAt}
              onChange={(event) => setScheduledAt(event.target.value)}
            />
          </FormField>
          <FormField label="Duration (minutes)" required>
            <Input
              required
              type="number"
              min="1"
              max="480"
              value={durationMinutes}
              onChange={(event) => setDurationMinutes(Number(event.target.value))}
            />
          </FormField>
          <FormField label="Session details">
            <Textarea
              maxLength={2000}
              value={sessionDescription}
              onChange={(event) => setSessionDescription(event.target.value)}
            />
          </FormField>
          <div className="flex flex-wrap gap-2">
            <Button type="submit" loading={sessionMutation.isPending}>Schedule session</Button>
            <Button type="button" variant="outline" onClick={() => setSessionOpen(false)}>Cancel</Button>
          </div>
          {sessionErrorText && (
            <Alert variant="danger" title="Could not schedule session">{sessionErrorText}</Alert>
          )}
        </form>
      )}
    </div>
  );
}

export default function CareerBidsPortalPage() {
  const bidsQuery = useQuery({
    queryKey: QUERY_KEYS.CAREER_BIDS_LIST,
    queryFn: () => getMyCareerBids({ page: 1, limit: 100 }),
  });

  if (bidsQuery.isPending) return <div className="flex justify-center py-16"><Spinner size="lg" /></div>;
  if (bidsQuery.isError) {
    return <Alert variant="danger" title="Could not load your bids">{errorMessage(bidsQuery.error)}</Alert>;
  }

  const bids = bidsQuery.data.items;
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-text">My job bids</h1>
        <p className="mt-1 text-sm text-text-muted">Track review, shortlist, and award decisions for your proposals.</p>
      </div>

      {bids.length === 0 ? (
        <Card className="p-6">
          <EmptyState
            title="You have not submitted any bids"
            description="Browse open career opportunities and send a proposal for work that matches your skills."
            action={<Link to={ROUTES.CAREER_OPPORTUNITIES}><Button>Browse opportunities</Button></Link>}
          />
        </Card>
      ) : (
        <div className="space-y-4">
          {bids.map((bid) => (
            <Card key={bid._id} className="space-y-4 p-5 sm:p-6">
              <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
                <div>
                  <p className="text-xs text-text-muted">Submitted {new Date(bid.createdAt).toLocaleString()}</p>
                  <h2 className="mt-1 text-lg font-semibold text-text">
                    {bid.serviceRequest?.serviceName || 'Career opportunity'}
                  </h2>
                  {bid.serviceRequest && (
                    <p className="mt-1 text-sm text-text-muted">
                      Your share: {formatKes(bid.serviceRequest.careerListing.payoutAmountKes)}
                    </p>
                  )}
                </div>
                <Badge variant={statusVariant(bid.status)}>{bid.status.replaceAll('_', ' ')}</Badge>
              </div>
              <p className="whitespace-pre-line border-t border-border pt-4 text-sm text-text-muted">{bid.proposal}</p>
              {bid.status === 'awarded' && (
                <AwardedSubmission bid={bid} />
              )}
              {bid.status === 'not_selected' && (
                <p className="text-sm text-text-muted">This opportunity was awarded to another applicant.</p>
              )}
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
