import { forwardRef, type InputHTMLAttributes } from 'react';
import { cn } from '@/utils/cn';

export interface DatePickerProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'type'> {
  invalid?: boolean;
}

export const DatePicker = forwardRef<HTMLInputElement, DatePickerProps>(
  ({ className, invalid, ...rest }, ref) => (
    <input
      ref={ref}
      type="date"
      className={cn(
        'h-10 w-full rounded border border-border bg-surface px-3 text-sm text-text',
        'focus:outline-none focus:ring-2 focus:ring-primary',
        'disabled:cursor-not-allowed disabled:opacity-60',
        invalid && 'border-danger focus:ring-danger',
        className,
      )}
      {...rest}
    />
  ),
);

DatePicker.displayName = 'DatePicker';

export default DatePicker;