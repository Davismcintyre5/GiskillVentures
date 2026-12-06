import { type ReactNode } from 'react';
import { cn } from '@/utils/cn';

export interface Tab {
  value: string;
  label: string;
}

export interface TabsProps {
  tabs: Tab[];
  value: string;
  onChange: (value: string) => void;
  className?: string;
  children?: ReactNode;
}

export const Tabs = ({ tabs, value, onChange, className, children }: TabsProps) => (
  <div className={className}>
    <div className="flex gap-1 border-b border-border">
      {tabs.map((t) => (
        <button
          key={t.value}
          type="button"
          onClick={() => onChange(t.value)}
          className={cn(
            'border-b-2 px-3 py-2 text-sm font-medium transition-colors',
            value === t.value
              ? 'border-primary text-primary'
              : 'border-transparent text-text-muted hover:text-text',
          )}
        >
          {t.label}
        </button>
      ))}
    </div>
    {children && <div className="mt-4">{children}</div>}
  </div>
);

export default Tabs;