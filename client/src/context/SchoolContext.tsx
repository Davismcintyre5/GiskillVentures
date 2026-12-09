import {
  createContext,
  useEffect,
  useMemo,
  type ReactNode,
} from 'react';
import { useQuery } from '@tanstack/react-query';
import { fetchSchool } from '@/api/public/school';
import { QUERY_KEYS } from '@/utils/constants';
import type { PublicSchool } from '@/types/public';

interface SchoolContextValue {
  school: PublicSchool | null;
  isLoading: boolean;
  isError: boolean;
  refetch: () => void;
}

export const SchoolContext = createContext<SchoolContextValue>({
  school: null,
  isLoading: true,
  isError: false,
  refetch: () => {},
});

const hexToRgbTriplet = (hex: string): string | null => {
  const cleaned = hex.replace('#', '');
  const full = cleaned.length === 3 ? cleaned.split('').map((c) => c + c).join('') : cleaned;
  if (full.length !== 6) return null;
  const r = parseInt(full.slice(0, 2), 16);
  const g = parseInt(full.slice(2, 4), 16);
  const b = parseInt(full.slice(4, 6), 16);
  if ([r, g, b].some((n) => Number.isNaN(n))) return null;
  return `${r} ${g} ${b}`;
};

const applyBrandColors = (school: PublicSchool) => {
  const root = document.documentElement;
  const primary = hexToRgbTriplet(school.primaryColor);
  const secondary = hexToRgbTriplet(school.secondaryColor);
  const accent = hexToRgbTriplet(school.accentColor);

  if (primary) root.style.setProperty('--color-primary', primary);
  if (secondary) root.style.setProperty('--color-secondary', secondary);
  if (accent) root.style.setProperty('--color-accent', accent);
};

export const SchoolProvider = ({ children }: { children: ReactNode }) => {
  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: QUERY_KEYS.SCHOOL,
    queryFn: fetchSchool,
    staleTime: Infinity,
    refetchOnWindowFocus: false,
    retry: 1,
  });

  useEffect(() => {
    if (data) applyBrandColors(data);
  }, [data]);

  const value = useMemo<SchoolContextValue>(
    () => ({
      school: data ?? null,
      isLoading,
      isError,
      refetch: () => {
        void refetch();
      },
    }),
    [data, isLoading, isError, refetch],
  );

  return <SchoolContext.Provider value={value}>{children}</SchoolContext.Provider>;
};

export default SchoolProvider;