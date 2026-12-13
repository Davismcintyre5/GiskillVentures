import { useState, useContext } from 'react';
import { Link, useNavigate, Navigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { AuthContext } from '@/context/AuthContext';
import { errorMessage } from '@/utils/errorMessage';
import { ROUTES } from '@/utils/constants';
import { Button, Input, FormField, Alert, Logo, Card } from '@/components/ui';

const schema = z.object({
  email: z.string().email('Invalid email address'),
  password: z.string().min(1, 'Password is required'),
});

type FormValues = z.infer<typeof schema>;

export default function TraineeLoginPage() {
  const { login, getDefaultRoute, user } = useContext(AuthContext);
  const navigate = useNavigate();
  const [error, setError] = useState<string | null>(null);

  const form = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: { email: '', password: '' },
  });

  if (user && user.role === 'trainee') {
    return <Navigate to={getDefaultRoute(user.role)} replace />;
  }

  const onSubmit = form.handleSubmit(async (values) => {
    setError(null);
    try {
      const loggedInUser = await login(values.email, values.password);
      
      if (loggedInUser.mustResetPassword) {
        navigate(ROUTES.TRAINEE_CHANGE_PASSWORD);
      } else {
        navigate(ROUTES.TRAINEE_DASHBOARD);
      }
    } catch (err) {
      setError(errorMessage(err));
    }
  });

  return (
    <div className="flex min-h-screen items-center justify-center bg-surface-muted px-4 py-12">
      <Card className="w-full max-w-md p-8">
        <div className="mb-8 flex flex-col items-center text-center">
          <Logo height={48} className="mb-4" />
          <h1 className="text-2xl font-bold text-text">Trainee Portal</h1>
          <p className="mt-1 text-sm text-text-muted">Sign in to access your courses</p>
        </div>

        {error && (
          <Alert variant="danger" title="Login failed" className="mb-6">
            {error}
          </Alert>
        )}

        <form onSubmit={onSubmit} className="space-y-4">
          <FormField label="Email address" htmlFor="email" error={form.formState.errors.email?.message} required>
            <Input id="email" type="email" placeholder="you@example.com" {...form.register('email')} invalid={!!form.formState.errors.email} />
          </FormField>

          <FormField label="Password" htmlFor="password" error={form.formState.errors.password?.message} required>
            <Input id="password" type="password" placeholder="••••••••" {...form.register('password')} invalid={!!form.formState.errors.password} />
          </FormField>

          <div className="flex items-center justify-between">
            <Link to={ROUTES.TRAINEE_FORGOT} className="text-sm text-accent hover:underline">
              Forgot password?
            </Link>
          </div>

          <Button type="submit" variant="primary" size="lg" className="w-full" loading={form.formState.isSubmitting}>
            Sign in
          </Button>
        </form>

        <div className="mt-6 text-center text-sm text-text-muted">
          Don't have an account?{' '}
          <Link to={ROUTES.TRAINEE_REGISTER} className="text-accent hover:underline">
            Register
          </Link>
        </div>
      </Card>
    </div>
  );
}