import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { forgotPassword } from '@/api/public/auth';
import { errorMessage } from '@/utils/errorMessage';
import { ROUTES } from '@/utils/constants';
import { Button, Input, FormField, Alert, Logo, Card } from '@/components/ui';

const schema = z.object({
  email: z.string().email('Invalid email address'),
});

type FormValues = z.infer<typeof schema>;

export default function TeacherForgotPasswordPage() {
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const form = useForm<FormValues>({
    resolver: zodResolver(schema),
  });

  const onSubmit = form.handleSubmit(async (values) => {
    setError(null);
    try {
      await forgotPassword(values.email);
      setSuccess(true);
    } catch (err) {
      setError(errorMessage(err));
    }
  });

  return (
    <div className="flex min-h-screen items-center justify-center bg-surface-muted px-4 py-12">
      <Card className="w-full max-w-md p-8">
        <div className="mb-8 flex flex-col items-center text-center">
          <Logo height={48} className="mb-4" />
          <h1 className="text-2xl font-bold text-text">Reset Password</h1>
          <p className="mt-1 text-sm text-text-muted">We'll send you a link to reset it.</p>
        </div>

        {error && <Alert variant="danger" title="Error" className="mb-6">{error}</Alert>}

        {success ? (
          <Alert variant="success" title="Check your email">
            If an account exists, a reset link is on its way.
          </Alert>
        ) : (
          <form onSubmit={onSubmit} className="space-y-4">
            <FormField label="Email address" htmlFor="email" error={form.formState.errors.email?.message} required>
              <Input id="email" type="email" placeholder="you@example.com" {...form.register('email')} invalid={!!form.formState.errors.email} />
            </FormField>

            <Button type="submit" variant="primary" size="lg" className="w-full" loading={form.formState.isSubmitting}>
              Send reset link
            </Button>
          </form>
        )}

        <div className="mt-6 text-center">
          <Link to={ROUTES.TEACHER_LOGIN} className="text-sm text-text-muted hover:text-text">
            Back to login
          </Link>
        </div>
      </Card>
    </div>
  );
}