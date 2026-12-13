import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { request } from '@/api/axios';
import { errorMessage } from '@/utils/errorMessage';
import { ROUTES } from '@/utils/constants';
import { Button, Input, FormField, Alert, Logo, Card } from '@/components/ui';

const schema = z.object({
  admissionNumber: z.string().min(3, 'Admission number required'),
  email: z.string().email('Invalid email address'),
  phone: z.string().min(9, 'Phone required'),
  password: z.string().min(8, 'Must be at least 8 characters'),
  confirm: z.string(),
}).refine((data) => data.password === data.confirm, {
  message: "Passwords don't match",
  path: ['confirm'],
});

type FormValues = z.infer<typeof schema>;

export default function TraineeRegisterPage() {
  const navigate = useNavigate();
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  const form = useForm<FormValues>({ resolver: zodResolver(schema) });

  const onSubmit = form.handleSubmit(async (values) => {
    setError(null);
    try {
      await request({
        url: '/trainee/auth/register',
        method: 'POST',
        data: {
          admissionNumber: values.admissionNumber,
          email: values.email,
          phone: values.phone,
          password: values.password,
        },
      });
      setSuccess(true);
      setTimeout(() => navigate(ROUTES.TRAINEE_LOGIN), 2000);
    } catch (err) {
      setError(errorMessage(err, 'We couldn\'t find a matching admission record.'));
    }
  });

  return (
    <div className="flex min-h-screen items-center justify-center bg-surface-muted px-4 py-12">
      <Card className="w-full max-w-md p-8">
        <div className="mb-8 flex flex-col items-center text-center">
          <Logo height={48} className="mb-4" />
          <h1 className="text-2xl font-bold text-text">Create Account</h1>
          <p className="mt-1 text-sm text-text-muted">Use your admission number to register.</p>
        </div>

        {error && <Alert variant="danger" title="Registration failed" className="mb-6">{error}</Alert>}
        {success && <Alert variant="success" title="Account created" className="mb-6">Redirecting to login...</Alert>}

        {!success && (
          <form onSubmit={onSubmit} className="space-y-4">
            <FormField label="Admission Number" required>
              <Input placeholder="e.g. GSV/0001" {...form.register('admissionNumber')} />
            </FormField>
            <FormField label="Email" required>
              <Input type="email" {...form.register('email')} />
            </FormField>
            <FormField label="Phone" required>
              <Input type="tel" {...form.register('phone')} placeholder="2547XXXXXXXX" />
            </FormField>
            <FormField label="Password" required>
              <Input type="password" {...form.register('password')} />
            </FormField>
            <FormField label="Confirm Password" required>
              <Input type="password" {...form.register('confirm')} />
            </FormField>

            <Button type="submit" variant="primary" size="lg" className="w-full" loading={form.formState.isSubmitting}>
              Create Account
            </Button>
          </form>
        )}

        <div className="mt-6 text-center text-sm text-text-muted">
          Already have an account?{' '}
          <Link to={ROUTES.TRAINEE_LOGIN} className="text-accent hover:underline">
            Log in
          </Link>
        </div>
      </Card>
    </div>
  );
}