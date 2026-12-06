import { type ReactNode } from 'react';
import { cn } from '@/utils/cn';
import Label from './label';

export interface FormFieldProps {
  label?: string;
  htmlFor?: string;
  error?: string;
  hint?: string;
  required?: boolean;
  className?: string;
  children: ReactNode;
}

export const FormField = ({
  label,
  htmlFor,
  error,
  hint,
  required,
  className,
  children,
}: FormFieldProps) => (
  <div className={cn('flex flex-col gap-1.5', className)}>
    {label && (
      <Label htmlFor={htmlFor} required={required}>
        {label}
      </Label>
    )}
    {children}
    {hint && !error && <p className="text-xs text-text-muted">{hint}</p>}
    {error && <p className="text-xs text-danger">{error}</p>}
  </div>
);

export default FormField;