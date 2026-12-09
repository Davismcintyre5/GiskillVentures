import { useState } from 'react';
import { useAuth } from '@/hooks/useAuth';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { request } from '@/api/axios'; // using central axios
import { useToast } from '@/hooks/useToast';
import { errorMessage } from '@/utils/errorMessage';
import { Card, Button, Input, FormField, Alert, Badge } from '@/components/ui';

const passwordSchema = z.object({
  currentPassword: z.string().min(1, 'Required'),
  newPassword: z.string().min(12, 'Must be at least 12 characters'),
  confirmPassword: z.string(),
}).refine((data) => data.newPassword === data.confirmPassword, {
  message: "Passwords don't match",
  path: ['confirmPassword'],
});

type PasswordForm = z.infer<typeof passwordSchema>;

export default function ProfilePage() {
  const { user } = useAuth();
  const { toast } = useToast();
  const [error, setError] = useState<string | null>(null);

  const form = useForm<PasswordForm>({
    resolver: zodResolver(passwordSchema),
  });

  const onSubmit = form.handleSubmit(async (values) => {
    setError(null);
    try {
      await request({
        url: '/auth/change-password', // Note: You will need to add this endpoint to the server
        method: 'POST',
        data: {
          currentPassword: values.currentPassword,
          newPassword: values.newPassword,
        },
      });
      toast({ title: 'Password changed successfully', variant: 'success' });
      form.reset();
    } catch (err) {
      setError(errorMessage(err));
    }
  });

  return (
    <div className="max-w-2xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-text">My Profile</h1>
        <p className="mt-1 text-sm text-text-muted">View your account details and update your password.</p>
      </div>

      <Card className="p-6">
        <h2 className="mb-4 text-lg font-semibold text-text">Account Information</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <p className="text-xs text-text-muted uppercase tracking-wider">Full Name</p>
            <p className="mt-1 text-sm font-medium text-text">{user?.name || '—'}</p>
          </div>
          <div>
            <p className="text-xs text-text-muted uppercase tracking-wider">Email</p>
            <p className="mt-1 text-sm font-medium text-text">{user?.email || '—'}</p>
          </div>
          <div>
            <p className="text-xs text-text-muted uppercase tracking-wider">Role</p>
            <div className="mt-1">
              <Badge variant="info">{user?.role || '—'}</Badge>
            </div>
          </div>
        </div>
      </Card>

      <Card className="p-6">
        <h2 className="mb-4 text-lg font-semibold text-text">Change Password</h2>
        
        {error && <Alert variant="danger" title="Error" className="mb-4">{error}</Alert>}

        <form onSubmit={onSubmit} className="space-y-4">
          <FormField label="Current Password" htmlFor="currentPassword" error={form.formState.errors.currentPassword?.message} required>
            <Input id="currentPassword" type="password" {...form.register('currentPassword')} />
          </FormField>

          <FormField label="New Password" htmlFor="newPassword" error={form.formState.errors.newPassword?.message} required>
            <Input id="newPassword" type="password" {...form.register('newPassword')} />
          </FormField>

          <FormField label="Confirm New Password" htmlFor="confirmPassword" error={form.formState.errors.confirmPassword?.message} required>
            <Input id="confirmPassword" type="password" {...form.register('confirmPassword')} />
          </FormField>

          <div className="pt-4">
            <Button type="submit" variant="primary" loading={form.formState.isSubmitting}>
              Update Password
            </Button>
          </div>
        </form>
      </Card>
    </div>
  );
}