import { useState } from 'react';
import type { FieldValues, UseFormReturn } from 'react-hook-form';
import { errorMessage } from '@/utils/errorMessage';

type SubmitResult<T> = {
  submitting: boolean;
  error: string | null;
  handleSubmit: () => Promise<void>;
  value: T | null;
};

export const useFormSubmit = <
  TForm extends FieldValues,
  TOut = unknown,
>(
  form: UseFormReturn<TForm>,
  submitFn: (values: TForm) => Promise<TOut>,
  opts: { onSuccess?: (result: TOut) => void; onError?: (err: unknown) => void } = {},
): SubmitResult<TOut> => {
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [value, setValue] = useState<TOut | null>(null);

  const handleSubmit = async () => {
    setError(null);
    await form.handleSubmit(async (values) => {
      setSubmitting(true);
      try {
        const result = await submitFn(values);
        setValue(result);
        opts.onSuccess?.(result);
      } catch (err) {
        const msg = errorMessage(err);
        setError(msg);
        opts.onError?.(err);
      } finally {
        setSubmitting(false);
      }
    })();
  };

  return { submitting, error, handleSubmit, value };
};

export default useFormSubmit;