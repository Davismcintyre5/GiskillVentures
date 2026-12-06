import { forwardRef, type TextareaHTMLAttributes } from 'react';
import { cn } from '@/utils/cn';

export interface TextareaProps extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  invalid?: boolean;
}

export const Textarea = forwardRef<HTMLTextAreaElement, TextareaProps>(
  ({ className, invalid, ...rest }, ref) => (
    <textarea
      ref={ref}
      className={cn(
        'min-h-[96px] w-full rounded border border-border bg-surface px-3 py-2 text-sm text-text',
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

Textarea.displayName = 'Textarea';

export default Textarea;