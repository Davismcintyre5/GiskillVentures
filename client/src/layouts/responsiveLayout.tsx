import { type ReactNode } from 'react';
import { useShortcuts } from '@/hooks/useShortcuts';

export interface ResponsiveLayoutProps {
  children: ReactNode;
}

export const ResponsiveLayout = ({ children }: ResponsiveLayoutProps) => {
  useShortcuts();

  return <div className="min-h-screen bg-surface text-text">{children}</div>;
};

export default ResponsiveLayout;