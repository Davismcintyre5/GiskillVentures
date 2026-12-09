import { type HTMLAttributes } from 'react';
import { cn } from '@/utils/cn';

export type AlertVariant = 'info' | 'success' | 'warning' | 'danger';

export interface AlertProps extends HTMLAttributes<HTMLDivElement> {
  variant?: AlertVariant;
  title?: string;
}

const variantClasses: Record<AlertVariant, string> = {
  info: 'border-primary/30 bg-primary/5 text-primary dark:border-sky-300/30 dark:bg-sky-950/30 dark:text-sky-200',
  success: 'border-success/30 bg-success/5 text-success',
  warning: 'border-warning/30 bg-warning/5 text-warning',
  danger: 'border-danger/30 bg-danger/5 text-danger',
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