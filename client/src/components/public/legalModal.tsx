import { useQuery } from '@tanstack/react-query';
import { Modal, Spinner, Alert } from '@/components/ui';
import { fetchLegal } from '@/api/public/legal';
import type { LegalType } from '@/types/public';

export interface LegalModalProps {
  type: LegalType | null;
  onClose: () => void;
}

const TITLES: Record<LegalType, string> = {
  terms: 'Terms of Service',
  privacy: 'Privacy Policy',
  refund: 'Refund Policy',
  cookie: 'Cookie Policy',
};

const hasHtml = (content: string) => /<[a-z][\s\S]*>/i.test(content);

const PlainTextLegalContent = ({ content }: { content: string }) => {
  const lines = content.replace(/\r/g, '').split('\n');
  const elements: JSX.Element[] = [];
  let paragraphLines: string[] = [];
  let bulletLines: string[] = [];

  const flushParagraph = () => {
    if (!paragraphLines.length) return;
    elements.push(
      <p key={`paragraph-${elements.length}`} className="leading-7 text-text-muted">
        {paragraphLines.join(' ')}
      </p>,
    );
    paragraphLines = [];
  };

  const flushBullets = () => {
    if (!bulletLines.length) return;
    elements.push(
      <ul key={`bullets-${elements.length}`} className="ml-5 list-disc space-y-2 text-text-muted">
        {bulletLines.map((line, index) => (
          <li key={`${line}-${index}`} className="pl-1 leading-7">{line.slice(2)}</li>
        ))}
      </ul>,
    );
    bulletLines = [];
  };

  lines.forEach((rawLine, index) => {
    const line = rawLine.trim();
    if (!line) {
      flushParagraph();
      flushBullets();
      return;
    }

    const section = line.match(/^(\d+)\.\s+(.+)$/);
    if (section) {
      flushParagraph();
      flushBullets();
      elements.push(
        <h3 key={`section-${index}`} className="flex items-baseline gap-3 text-lg font-semibold text-text">
          <span className="inline-flex h-7 min-w-7 items-center justify-center rounded-full bg-primary/10 px-2 text-sm text-primary">
            {section[1]}
          </span>
          <span>{section[2]}</span>
        </h3>,
      );
      return;
    }

    if (line.startsWith('- ')) {
      flushParagraph();
      bulletLines.push(line);
      return;
    }

    flushBullets();
    if (index === 0) {
      elements.push(<h2 key="document-title" className="text-xl font-bold text-text">{line}</h2>);
    } else if (/^(Effective Date|Website):/i.test(line)) {
      elements.push(<p key={`meta-${index}`} className="text-sm font-medium text-text-muted">{line}</p>);
    } else {
      paragraphLines.push(line);
    }
  });

  flushParagraph();
  flushBullets();

  return <div className="space-y-4">{elements}</div>;
};

export const LegalModal = ({ type, onClose }: LegalModalProps) => {
  const { data, isLoading, isError } = useQuery({
    queryKey: ['legal', type],
    queryFn: () => fetchLegal(type as LegalType),
    enabled: !!type,
    staleTime: 5 * 60_000,
  });

  return (
    <Modal
      open={!!type}
      onClose={onClose}
      title={type ? TITLES[type] : ''}
      size="lg"
    >
      <div className="max-h-[70vh] overflow-y-auto pr-2">
        {isLoading && (
          <div className="flex justify-center py-8">
            <Spinner />
          </div>
        )}

        {isError && (
          <Alert variant="danger" title="Could not load document">
            Please try again later.
          </Alert>
        )}

        {data && (
          <>
            {hasHtml(data.content) ? (
              <div
                className="prose prose-sm max-w-none text-text"
                dangerouslySetInnerHTML={{ __html: data.content }}
              />
            ) : (
              <PlainTextLegalContent content={data.content} />
            )}
            <p className="mt-6 border-t border-border pt-3 text-xs text-text-muted">
              Version {data.version} · Effective{' '}
              {new Date(data.effectiveAt).toLocaleDateString()}
            </p>
          </>
        )}
      </div>
    </Modal>
  );
};

export default LegalModal;