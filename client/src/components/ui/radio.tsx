import { forwardRef, type InputHTMLAttributes } from 'react';
import { cn } from '@/utils/cn';

export interface RadioProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'type'> {
  label?: string;
}

export const Radio = forwardRef<HTMLInputElement, RadioProps>(
  ({ className, label, id, ...rest }, ref) => (
    <label
      htmlFor={id}
      className={cn('inline-flex cursor-pointer items-center gap-2 text-sm text-text', className)}
    >
      <input
        ref={ref}
        id={id}
        type="radio"
        className="h-4 w-4 border-border text-primary focus:ring-primary"
        {...rest}
      />
      {label && <span>{label}</span>}
    </label>
  ),
);

Radio.displayName = 'Radio';

export default Radio;