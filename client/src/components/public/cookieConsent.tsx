import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Button } from '@/components/ui';
import { ROUTES } from '@/utils/constants';
import { storage } from '@/utils/storage';

const STORAGE_KEY = 'cookie-consent';

type ConsentValue = 'accepted' | 'declined' | null;

export const CookieConsent = () => {
  const [consent, setConsent] = useState<ConsentValue>(() =>
    storage.get<ConsentValue>(STORAGE_KEY),
  );
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (consent === null) {
      const t = setTimeout(() => setVisible(true), 800);
      return () => clearTimeout(t);
    }
  }, [consent]);

  const handleAccept = () => {
    storage.set<ConsentValue>(STORAGE_KEY, 'accepted');
    setConsent('accepted');
    setVisible(false);
  };

  const handleDecline = () => {
    storage.set<ConsentValue>(STORAGE_KEY, 'declined');
    setConsent('declined');
    setVisible(false);
  };

  if (!visible) return null;

  return (
    <div className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-surface p-4 shadow-lg">
      <div className="mx-auto flex max-w-7xl flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-sm text-text-muted">
          We use cookies to keep you signed in and improve your experience. See our{' '}
          <Link to={ROUTES.LEGAL('cookie')} className="text-primary underline">
            cookie policy
          </Link>
          .
        </p>
        <div className="flex gap-2 shrink-0">
          <Button variant="ghost" size="sm" onClick={handleDecline}>
            Decline
          </Button>
          <Button variant="primary" size="sm" onClick={handleAccept}>
            Accept
          </Button>
        </div>
      </div>
    </div>
  );
};

export default CookieConsent;