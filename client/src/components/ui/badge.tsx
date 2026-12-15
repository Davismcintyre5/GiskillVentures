import { type HTMLAttributes } from 'react';
import { cn } from '@/utils/cn';

export type BadgeVariant = 'default' | 'success' | 'warning' | 'danger' | 'info' | 'accent';

export interface BadgeProps extends HTMLAttributes<HTMLSpanElement> {
  variant?: BadgeVariant;
}

const variantClasses: Record<BadgeVariant, string> = {
  default: 'bg-surface-muted text-text',
  success: 'bg-success/10 text-success',
  warning: 'bg-warning/10 text-warning',
  danger: 'bg-danger/10 text-danger',
  info: 'bg-primary/10 text-primary dark:bg-primary/20 dark:text-primary-fg',
  accent: 'bg-accent/10 text-accent',
};

export const Badge = ({ variant = 'default', className, children, ...rest }: BadgeProps) => (
  <span
    className={cn(
      'inline-flex items-center rounded px-2 py-0.5 text-xs font-medium',
      variantClasses[variant],
      className,
    )}
    {...rest}
  >
    {children}
  </span>
);

export default Badge;