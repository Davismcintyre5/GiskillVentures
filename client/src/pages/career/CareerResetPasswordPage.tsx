import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { resetPassword } from '@/api/public/auth';
import { Alert, Button, FormField, Input } from '@/components/ui';
import CareerAuthShell from '@/components/career/CareerAuthShell';
import { errorMessage } from '@/utils/errorMessage';
import { ROUTES } from '@/utils/constants';

const schema = z.object({
  password: z.string().min(8, 'Password must be at least 8 characters').max(128),
  confirm: z.string(),
}).refine((data) => data.password === data.confirm, {
  message: "Passwords don't match",
  path: ['confirm'],
});
type FormValues = z.infer<typeof schema>;

export default function CareerResetPasswordPage() {
  const { token } = useParams<{ token: string }>();
  const navigate = useNavigate();
  const [error, setError] = useState<string | null>(null);
  const form = useForm<FormValues>({ resolver: zodResolver(schema) });

  const onSubmit = form.handleSubmit(async ({ password }) => {
    if (!token) {
      setError('The reset link is invalid or incomplete.');
      return;
    }
    setError(null);
    try {
      await resetPassword(token, password);
      navigate(ROUTES.CAREER_LOGIN);
    } catch (resetError) {
      setError(errorMessage(resetError));
    }
  });

  return (
    <CareerAuthShell title="Set a new password" description="Choose a strong, unique password">
      {error && <Alert variant="danger" title="Could not reset password" className="mb-5">{error}</Alert>}
      <form onSubmit={onSubmit} className="space-y-4">
        <FormField label="New password" htmlFor="password" error={form.formState.errors.password?.message} required>
          <Input id="password" type="password" autoComplete="new-password" {...form.register('password')} />
        </FormField>
        <FormField label="Confirm password" htmlFor="confirm" error={form.formState.errors.confirm?.message} required>
          <Input id="confirm" type="password" autoComplete="new-password" {...form.register('confirm')} />
        </FormField>
        <Button type="submit" variant="primary" size="lg" className="w-full" loading={form.formState.isSubmitting}>
          Reset password
        </Button>
      </form>
      <p className="mt-6 text-center text-sm">
        <Link to={ROUTES.CAREER_LOGIN} className="text-text-muted hover:text-text">Back to sign in</Link>
      </p>
    </CareerAuthShell>
  );
}
