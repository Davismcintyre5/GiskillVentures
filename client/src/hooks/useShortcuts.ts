import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  HEALTH_SHORTCUT_KEY,
  HEALTH_ACCESS_QUERY_PARAM,
  ROUTES,
} from '@/utils/constants';

export const useShortcuts = (): void => {
  const navigate = useNavigate();

  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (
        e.ctrlKey &&
        e.shiftKey &&
        e.key.toLowerCase() === HEALTH_SHORTCUT_KEY
      ) {
        e.preventDefault();
        const hash = window.prompt('Health access hash:');
        if (hash && hash.trim().length > 0) {
          navigate(
            `${ROUTES.SCHOOL_HEALTH}?${HEALTH_ACCESS_QUERY_PARAM}=${encodeURIComponent(hash.trim())}`,
          );
        }
      }
    };

    window.addEventListener('keydown', handler);
    return () => {
      window.removeEventListener('keydown', handler);
    };
  }, [navigate]);
};

export default useShortcuts;