import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { forgotPassword } from '@/api/public/auth';
import { Alert, Button, FormField, Input } from '@/components/ui';
import CareerAuthShell from '@/components/career/CareerAuthShell';
import { errorMessage } from '@/utils/errorMessage';
import { ROUTES } from '@/utils/constants';

const schema = z.object({ email: z.string().email('Enter a valid email address') });
type FormValues = z.infer<typeof schema>;

export default function CareerForgotPasswordPage() {
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const form = useForm<FormValues>({ resolver: zodResolver(schema) });

  const onSubmit = form.handleSubmit(async ({ email }) => {
    setError(null);
    try {
      await forgotPassword(email);
      setSent(true);
    } catch (requestError) {
      setError(errorMessage(requestError));
    }
  });

  return (
    <CareerAuthShell title="Reset password" description="We will send a password reset link if the account exists">
      {error && <Alert variant="danger" title="Could not send reset link" className="mb-5">{error}</Alert>}
      {sent ? (
        <Alert variant="success" title="Check your email">
          If an account exists, a reset link is on its way.
        </Alert>
      ) : (
        <form onSubmit={onSubmit} className="space-y-4">
          <FormField label="Email address" htmlFor="email" error={form.formState.errors.email?.message} required>
            <Input id="email" type="email" autoComplete="email" {...form.register('email')} />
          </FormField>
          <Button type="submit" variant="primary" size="lg" className="w-full" loading={form.formState.isSubmitting}>
            Send reset link
          </Button>
        </form>
      )}
      <p className="mt-6 text-center text-sm">
        <Link to={ROUTES.CAREER_LOGIN} className="text-text-muted hover:text-text">Back to sign in</Link>
      </p>
    </CareerAuthShell>
  );
}
