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
            <div
              className="prose prose-sm max-w-none text-text"
              dangerouslySetInnerHTML={{ __html: data.content }}
            />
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