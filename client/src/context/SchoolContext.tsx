import {
  createContext,
  useEffect,
  useMemo,
  type ReactNode,
} from 'react';
import { useQuery } from '@tanstack/react-query';
import { useContext } from 'react';
import { fetchSchool } from '@/api/public/school';
import { QUERY_KEYS } from '@/utils/constants';
import type { PublicSchool } from '@/types/public';
import { ThemeContext } from '@/context/ThemeContext';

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

const luminance = (triplet: string) => {
  const channels = triplet.split(' ').map((channel) => Number(channel) / 255);
  const linear = channels.map((channel) =>
    channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4,
  );
  return 0.2126 * linear[0] + 0.7152 * linear[1] + 0.0722 * linear[2];
};

const foregroundFor = (background: string) => {
  const backgroundLuminance = luminance(background);
  const darkText = '15 23 42';
  const darkContrast = (backgroundLuminance + 0.05) / (luminance(darkText) + 0.05);
  const lightContrast = 1.05 / (backgroundLuminance + 0.05);
  return darkContrast >= lightContrast ? darkText : '255 255 255';
};

const BRAND_COLOR_PROPERTIES = [
  '--color-primary',
  '--color-primary-fg',
  '--color-secondary',
  '--color-secondary-fg',
  '--color-accent',
  '--color-accent-fg',
];

const applyBrandColors = (school: PublicSchool, theme: 'light' | 'dark') => {
  const root = document.documentElement;
  BRAND_COLOR_PROPERTIES.forEach((property) => root.style.removeProperty(property));
  if (theme === 'dark') return;

  const primary = hexToRgbTriplet(school.primaryColor);
  const secondary = hexToRgbTriplet(school.secondaryColor);
  const accent = hexToRgbTriplet(school.accentColor);

  if (primary) {
    root.style.setProperty('--color-primary', primary);
    root.style.setProperty('--color-primary-fg', foregroundFor(primary));
  }
  if (secondary) {
    root.style.setProperty('--color-secondary', secondary);
    root.style.setProperty('--color-secondary-fg', foregroundFor(secondary));
  }
  if (accent) {
    root.style.setProperty('--color-accent', accent);
    root.style.setProperty('--color-accent-fg', foregroundFor(accent));
  }
};

export const SchoolProvider = ({ children }: { children: ReactNode }) => {
  const { resolved } = useContext(ThemeContext);
  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: QUERY_KEYS.SCHOOL,
    queryFn: fetchSchool,
    staleTime: Infinity,
    refetchOnWindowFocus: false,
    retry: 1,
  });

  useEffect(() => {
    if (data) applyBrandColors(data, resolved);
  }, [data, resolved]);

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