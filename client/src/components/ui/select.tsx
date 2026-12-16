import { forwardRef, type SelectHTMLAttributes } from 'react';
import { cn } from '@/utils/cn';

export interface SelectOption {
  value: string;
  label: string;
  disabled?: boolean;
}

export interface SelectProps extends SelectHTMLAttributes<HTMLSelectElement> {
  options: SelectOption[];
  invalid?: boolean;
  placeholder?: string;
}

export const Select = forwardRef<HTMLSelectElement, SelectProps>(
  ({ className, options, invalid, placeholder, ...rest }, ref) => (
    <select
      ref={ref}
      className={cn(
        'h-10 w-full appearance-none rounded border border-border bg-surface px-3 pr-8 text-sm text-text',
        'focus:outline-none focus:ring-2 focus:ring-primary',
        'disabled:cursor-not-allowed disabled:opacity-60',
        invalid && 'border-danger focus:ring-danger',
        className,
      )}
      {...rest}
    >
      {placeholder && (
        <option value="">
          {placeholder}
        </option>
      )}
      {options.map((opt) => (
        <option key={opt.value} value={opt.value} disabled={opt.disabled}>
          {opt.label}
        </option>
      ))}
    </select>
  ),
);

Select.displayName = 'Select';

export default Select;