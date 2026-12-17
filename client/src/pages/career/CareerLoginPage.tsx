import { useState, useContext } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { AuthContext } from '@/context/AuthContext';
import { errorMessage } from '@/utils/errorMessage';
import { ROUTES } from '@/utils/constants';
import { Alert, Button, FormField, Input } from '@/components/ui';
import CareerAuthShell from '@/components/career/CareerAuthShell';

const schema = z.object({
  email: z.string().email('Enter a valid email address'),
  password: z.string().min(1, 'Password is required'),
});

type FormValues = z.infer<typeof schema>;

export default function CareerLoginPage() {
  const { login, logout, user } = useContext(AuthContext);
  const navigate = useNavigate();
  const [error, setError] = useState<string | null>(null);
  const form = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: { email: '', password: '' },
  });

  if (user?.role === 'career_applicant') {
    return <Navigate to={ROUTES.CAREER_DASHBOARD} replace />;
  }

  const onSubmit = form.handleSubmit(async (values) => {
    setError(null);
    try {
      const loggedInUser = await login(values.email, values.password);
      if (loggedInUser.role !== 'career_applicant') {
        await logout();
        setError('This account does not have access to the Career Portal.');
        return;
      }
      navigate(ROUTES.CAREER_DASHBOARD);
    } catch (loginError) {
      setError(errorMessage(loginError));
    }
  });

  return (
    <CareerAuthShell title="Career Portal" description="Sign in to manage your applications">
      {error && <Alert variant="danger" title="Unable to sign in" className="mb-5">{error}</Alert>}
      <form onSubmit={onSubmit} className="space-y-4">
        <FormField label="Email address" htmlFor="email" error={form.formState.errors.email?.message} required>
          <Input id="email" type="email" autoComplete="email" {...form.register('email')} />
        </FormField>
        <FormField label="Password" htmlFor="password" error={form.formState.errors.password?.message} required>
          <Input id="password" type="password" autoComplete="current-password" {...form.register('password')} />
        </FormField>
        <div className="text-right">
          <Link to={ROUTES.CAREER_FORGOT} className="text-sm text-accent hover:underline">
            Forgot password?
          </Link>
        </div>
        <Button type="submit" variant="primary" size="lg" className="w-full" loading={form.formState.isSubmitting}>
          Sign in
        </Button>
      </form>
      <p className="mt-6 text-center text-sm text-text-muted">
        New applicant?{' '}
        <Link to={ROUTES.CAREER_REGISTER} className="font-medium text-accent hover:underline">
          Create an account
        </Link>
      </p>
      <p className="mt-2 text-center text-sm text-text-muted">
        Need to activate your account?{' '}
        <Link to={ROUTES.CAREER_ACTIVATE} className="font-medium text-accent hover:underline">
          Resend activation email
        </Link>
      </p>
    </CareerAuthShell>
  );
}
