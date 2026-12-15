import { forwardRef, type ButtonHTMLAttributes } from 'react';
import { cn } from '@/utils/cn';

export type ButtonVariant = 'primary' | 'secondary' | 'accent' | 'ghost' | 'danger' | 'outline';
export type ButtonSize = 'sm' | 'md' | 'lg';

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
  block?: boolean; // New prop for full-width on mobile
}

const variantClasses: Record<ButtonVariant, string> = {
  primary:
    'bg-primary text-primary-fg hover:opacity-90 focus-visible:ring-2 focus-visible:ring-primary',
  secondary:
    'bg-secondary text-secondary-fg hover:opacity-90 focus-visible:ring-2 focus-visible:ring-secondary',
  accent:
    'bg-accent text-accent-fg hover:opacity-90 focus-visible:ring-2 focus-visible:ring-accent',
  ghost:
    'bg-transparent text-text hover:bg-surface-muted focus-visible:ring-2 focus-visible:ring-primary',
  danger:
    'bg-danger text-danger-fg hover:opacity-90 focus-visible:ring-2 focus-visible:ring-danger',
  outline:
    'border border-border bg-transparent text-text hover:bg-surface-muted focus-visible:ring-2 focus-visible:ring-primary',
};

const sizeClasses: Record<ButtonSize, string> = {
  sm: 'h-8 px-3 text-xs sm:text-sm',
  md: 'h-10 px-4 text-sm',
  lg: 'h-12 px-6 text-sm sm:text-base',
};

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  (
    { 
      className, 
      variant = 'primary', 
      size = 'md', 
      loading = false, 
      block = false,
      disabled, 
      children, 
      ...rest 
    },
    ref,
  ) => (
    <button
      ref={ref}
      disabled={disabled || loading}
      className={cn(
        'inline-flex items-center justify-center gap-2 rounded font-medium transition-all duration-200',
        'focus:outline-none disabled:cursor-not-allowed disabled:opacity-60',
        'active:scale-[0.98]', // Slight tap feedback on mobile
        variantClasses[variant],
        sizeClasses[size],
        block ? 'w-full' : 'w-auto',
        className,
      )}
      {...rest}
    >
      {loading && (
        <span
          className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent"
          aria-hidden
        />
      )}
      {children}
    </button>
  ),
);

Button.displayName = 'Button';

export default Button;