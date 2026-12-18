import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Alert, Badge, Card, EmptyState, Spinner } from '@/components/ui';
import { listStudyAbroadMessages } from '@/api/school/studyAbroad';
import { errorMessage } from '@/utils/errorMessage';

export default function StudyAbroadMessagesPage() {
  const [page, setPage] = useState(1);
  const messagesQuery = useQuery({
    queryKey: ['study-abroad-messages', page],
    queryFn: () => listStudyAbroadMessages({ page, limit: 20 }),
  });

  if (messagesQuery.isPending) {
    return <div className="flex justify-center py-16"><Spinner size="lg" /></div>;
  }
  if (messagesQuery.isError) {
    return <Alert variant="danger" title="Could not load Study Abroad messages">
      {errorMessage(messagesQuery.error)}
    </Alert>;
  }

  const { items, meta } = messagesQuery.data;
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-text">Study Abroad</h1>
        <p className="mt-1 text-sm text-text-muted">
          Contact requests submitted from the public Study Abroad page.
        </p>
      </div>

      {items.length === 0 ? (
        <Card className="p-6">
          <EmptyState title="No Study Abroad contacts yet" description="New inquiries will appear here." />
        </Card>
      ) : (
        <div className="space-y-4">
          {items.map((item) => (
            <Card key={item._id} className="p-5">
              <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
                <div>
                  <p className="text-xs text-text-muted">{new Date(item.createdAt).toLocaleString()}</p>
                  <h2 className="mt-1 text-lg font-semibold text-text">{item.name}</h2>
                  <p className="mt-1 text-sm text-text-muted">
                    <a className="text-accent underline" href={`mailto:${item.email}`}>{item.email}</a>
                    {item.phone && <> · <a className="text-accent underline" href={`tel:${item.phone}`}>{item.phone}</a></>}
                  </p>
                </div>
                <Badge variant={item.status === 'new' ? 'warning' : 'default'}>{item.status}</Badge>
              </div>
              <p className="mt-4 whitespace-pre-line border-t border-border pt-4 text-sm text-text">{item.message}</p>
            </Card>
          ))}
          {meta.totalPages > 1 && (
            <div className="flex justify-between">
              <button type="button" disabled={page <= 1} onClick={() => setPage((current) => current - 1)}>Previous</button>
              <button type="button" disabled={page >= meta.totalPages} onClick={() => setPage((current) => current + 1)}>Next</button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
