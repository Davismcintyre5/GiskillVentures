import { type HTMLAttributes } from 'react';
import { cn } from '@/utils/cn';

export type AlertVariant = 'info' | 'success' | 'warning' | 'danger';

export interface AlertProps extends HTMLAttributes<HTMLDivElement> {
  variant?: AlertVariant;
  title?: string;
}

const variantClasses: Record<AlertVariant, string> = {
  info: 'border-primary/30 bg-primary/10 text-primary dark:bg-primary/20 dark:text-primary-fg',
  success: 'border-success/30 bg-success/10 text-success dark:bg-success/20 dark:text-success',
  warning: 'border-warning/30 bg-warning/10 text-warning dark:bg-warning/20 dark:text-warning',
  danger: 'border-danger/30 bg-danger/10 text-danger dark:bg-danger/20 dark:text-danger',
};

export const Alert = ({ variant = 'info', title, className, children, ...rest }: AlertProps) => (
  <div
    role="alert"
    className={cn('rounded border px-4 py-3 text-sm', variantClasses[variant], className)}
    {...rest}
  >
    {title && <p className="mb-1 font-semibold">{title}</p>}
    {children}
  </div>
);

export default Alert;