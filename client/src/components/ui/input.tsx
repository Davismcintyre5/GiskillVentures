import { forwardRef, type InputHTMLAttributes } from 'react';
import { cn } from '@/utils/cn';

export interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  invalid?: boolean;
}

export const Input = forwardRef<HTMLInputElement, InputProps>(
  ({ className, invalid, ...rest }, ref) => (
    <input
      ref={ref}
      className={cn(
        'h-10 w-full rounded border border-border bg-surface px-3 text-sm text-text',
        'placeholder:text-text-muted',
        'focus:outline-none focus:ring-2 focus:ring-primary',
        'disabled:cursor-not-allowed disabled:opacity-60',
        invalid && 'border-danger focus:ring-danger',
        className,
      )}
      {...rest}
    />
  ),
);

Input.displayName = 'Input';

export default Input;