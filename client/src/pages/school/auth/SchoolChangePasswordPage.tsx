import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useAuth } from '@/hooks/useAuth';
import { request } from '@/api/axios';
import { errorMessage } from '@/utils/errorMessage';
import { Button, Input, FormField, Alert, Logo, Card } from '@/components/ui';

const schema = z.object({
  currentPassword: z.string().min(1, 'Current password is required'),
  password: z.string().min(12, 'Must be at least 12 characters'),
  confirm: z.string(),
}).refine((data) => data.password === data.confirm, {
  message: "Passwords don't match",
  path: ['confirm'],
});

type FormValues = z.infer<typeof schema>;

export default function SchoolChangePasswordPage() {
  const { user, getDefaultRoute, refetchUser } = useAuth();
  const navigate = useNavigate();
  const [error, setError] = useState<string | null>(null);

  const form = useForm<FormValues>({
    resolver: zodResolver(schema),
  });

  const onSubmit = form.handleSubmit(async (values) => {
    setError(null);
    try {
      await request({
        url: '/auth/change-password',
        method: 'POST',
        data: {
          currentPassword: values.currentPassword,
          newPassword: values.password,
        },
      });
      
      await refetchUser(); // Refresh the user so mustResetPassword becomes false
      
      if (user) {
        navigate(getDefaultRoute(user.role));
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
          <h1 className="text-2xl font-bold text-text">Set your password</h1>
          <p className="mt-1 text-sm text-text-muted">
            You are using a temporary password. Please set a new one to continue.
          </p>
        </div>

        {error && <Alert variant="danger" title="Error" className="mb-6">{error}</Alert>}

        <form onSubmit={onSubmit} className="space-y-4">
          <FormField label="Current / temporary password" htmlFor="currentPassword" error={form.formState.errors.currentPassword?.message} required>
            <Input id="currentPassword" type="password" {...form.register('currentPassword')} invalid={!!form.formState.errors.currentPassword} />
          </FormField>

          <FormField label="New password" htmlFor="password" error={form.formState.errors.password?.message} required>
            <Input id="password" type="password" {...form.register('password')} invalid={!!form.formState.errors.password} />
          </FormField>

          <FormField label="Confirm password" htmlFor="confirm" error={form.formState.errors.confirm?.message} required>
            <Input id="confirm" type="password" {...form.register('confirm')} invalid={!!form.formState.errors.confirm} />
          </FormField>

          <Button type="submit" variant="primary" size="lg" className="w-full" loading={form.formState.isSubmitting}>
            Update & Continue
          </Button>
        </form>
      </Card>
    </div>
  );
}