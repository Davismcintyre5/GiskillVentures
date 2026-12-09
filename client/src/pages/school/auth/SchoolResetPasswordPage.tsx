import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { resetPassword } from '@/api/public/auth';
import { errorMessage } from '@/utils/errorMessage';
import { ROUTES } from '@/utils/constants';
import { Button, Input, FormField, Alert, Logo, Card } from '@/components/ui';

const schema = z.object({
  password: z.string().min(12, 'Must be at least 12 characters'),
  confirm: z.string(),
}).refine((data) => data.password === data.confirm, {
  message: "Passwords don't match",
  path: ['confirm'],
});

type FormValues = z.infer<typeof schema>;

export default function SchoolResetPasswordPage() {
  const { token } = useParams<{ token: string }>();
  const navigate = useNavigate();
  const [error, setError] = useState<string | null>(null);

  const form = useForm<FormValues>({
    resolver: zodResolver(schema),
  });

  const onSubmit = form.handleSubmit(async (values) => {
    if (!token) {
      setError('Invalid or missing reset token');
      return;
    }
    setError(null);
    try {
      await resetPassword(token, values.password);
      navigate(ROUTES.SCHOOL_LOGIN);
    } catch (err) {
      setError(errorMessage(err));
    }
  });

  return (
    <div className="flex min-h-screen items-center justify-center bg-surface-muted px-4 py-12">
      <Card className="w-full max-w-md p-8">
        <div className="mb-8 flex flex-col items-center text-center">
          <Logo height={48} className="mb-4" />
          <h1 className="text-2xl font-bold text-text">Set new password</h1>
          <p className="mt-1 text-sm text-text-muted">Choose a strong, unique password.</p>
        </div>

        {error && <Alert variant="danger" title="Error" className="mb-6">{error}</Alert>}

        <form onSubmit={onSubmit} className="space-y-4">
          <FormField label="New password" htmlFor="password" error={form.formState.errors.password?.message} required>
            <Input id="password" type="password" {...form.register('password')} invalid={!!form.formState.errors.password} />
          </FormField>

          <FormField label="Confirm password" htmlFor="confirm" error={form.formState.errors.confirm?.message} required>
            <Input id="confirm" type="password" {...form.register('confirm')} invalid={!!form.formState.errors.confirm} />
          </FormField>

          <Button type="submit" variant="primary" size="lg" className="w-full" loading={form.formState.isSubmitting}>
            Reset password
          </Button>
        </form>
      </Card>
    </div>
  );
}