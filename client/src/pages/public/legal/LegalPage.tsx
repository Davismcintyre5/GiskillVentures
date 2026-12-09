import { useParams, Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { fetchLegal } from '@/api/public/legal';
import { Spinner, Alert, Button } from '@/components/ui';
import { ROUTES } from '@/utils/constants';
import type { LegalType } from '@/types/public';

const VALID: LegalType[] = ['terms', 'privacy', 'refund', 'cookie'];

export default function LegalPage() {
  const { type } = useParams<{ type: string }>();
  const isValid = VALID.includes(type as LegalType);

  const { data, isLoading, isError } = useQuery({
    queryKey: ['legal', type],
    queryFn: () => fetchLegal(type as LegalType),
    enabled: isValid,
    staleTime: 5 * 60_000,
  });

  if (!isValid) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16">
        <Alert variant="danger" title="Invalid document">
          <Link to={ROUTES.HOME} className="underline">Back to home</Link>
        </Alert>
      </div>
    );
  }

  if (isLoading) {
    return (
      <div className="flex justify-center py-20">
        <Spinner size="lg" />
      </div>
    );
  }

  if (isError || !data) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16">
        <Alert variant="danger" title="Document not available">
          <Link to={ROUTES.HOME} className="underline">Back to home</Link>
        </Alert>
      </div>
    );
  }

  return (
    <section className="bg-surface py-12 sm:py-16">
      <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8">
        <h1 className="mb-2 text-3xl font-bold tracking-tight text-text">{data.title}</h1>
        <p className="mb-8 text-xs text-text-muted">
          Version {data.version} · Effective {new Date(data.effectiveAt).toLocaleDateString()}
        </p>
        <div
          className="prose prose-sm max-w-none text-text"
          dangerouslySetInnerHTML={{ __html: data.content }}
        />
        <div className="mt-10">
          <Link to={ROUTES.HOME}>
            <Button variant="outline">Back to home</Button>
          </Link>
        </div>
      </div>
    </section>
  );
}