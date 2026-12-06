import { type LabelHTMLAttributes } from 'react';
import { cn } from '@/utils/cn';

export interface LabelProps extends LabelHTMLAttributes<HTMLLabelElement> {
  required?: boolean;
}

export const Label = ({ className, required, children, ...rest }: LabelProps) => (
  <label className={cn('block text-sm font-medium text-text', className)} {...rest}>
    {children}
    {required && <span className="ml-1 text-danger">*</span>}
  </label>
);

export default Label;