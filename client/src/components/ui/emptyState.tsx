import { type ReactNode } from 'react';
import { cn } from '@/utils/cn';

export interface EmptyStateProps {
  title: string;
  description?: string;
  icon?: ReactNode;
  action?: ReactNode;
  className?: string;
}

export const EmptyState = ({ title, description, icon, action, className }: EmptyStateProps) => (
  <div className={cn('flex flex-col items-center justify-center gap-2 py-12 text-center', className)}>
    {icon && <div className="text-text-muted">{icon}</div>}
    <h3 className="text-base font-semibold text-text">{title}</h3>
    {description && <p className="max-w-md text-sm text-text-muted">{description}</p>}
    {action && <div className="mt-3">{action}</div>}
  </div>
);

export default EmptyState;