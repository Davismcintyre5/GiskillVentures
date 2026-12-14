import { useRef, useState, type ChangeEvent } from 'react';
import { useMutation } from '@tanstack/react-query';
import { useAuth } from '@/hooks/useAuth';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { request } from '@/api/axios';
import { deleteMyAvatar, uploadMyAvatar } from '@/api/public/profile';
import { useToast } from '@/hooks/useToast';
import { errorMessage } from '@/utils/errorMessage';
import { Avatar, Card, Button, Input, FormField, Alert, Badge } from '@/components/ui';

const createPasswordSchema = (minLength: number) => z.object({
  currentPassword: z.string().min(1, 'Required'),
  newPassword: z.string().min(minLength, `Must be at least ${minLength} characters`),
  confirmPassword: z.string(),
}).refine((data) => data.newPassword === data.confirmPassword, {
  message: "Passwords don't match",
  path: ['confirmPassword'],
});

type PasswordForm = z.infer<ReturnType<typeof createPasswordSchema>>;

const ALLOWED_AVATAR_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);
const MAX_AVATAR_SIZE = 5 * 1024 * 1024;

export default function ProfilePage() {
  const { user, updateUser } = useAuth();
  const { toast } = useToast();
  const [error, setError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const passwordMinLength =
    user && ['super_admin', 'admin', 'accountant'].includes(user.role) ? 12 : 8;

  const form = useForm<PasswordForm>({
    resolver: zodResolver(createPasswordSchema(passwordMinLength)),
  });

  const uploadMutation = useMutation({
    mutationFn: uploadMyAvatar,
    onSuccess: ({ avatarUrl }) => {
      updateUser({ avatarUrl });
      toast({ title: 'Profile photo updated', variant: 'success' });
    },
    onError: (uploadError) => {
      toast({ title: 'Could not upload profile photo', message: errorMessage(uploadError), variant: 'danger' });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: deleteMyAvatar,
    onSuccess: ({ avatarUrl }) => {
      updateUser({ avatarUrl });
      toast({ title: 'Profile photo removed', variant: 'success' });
    },
    onError: (deleteError) => {
      toast({ title: 'Could not remove profile photo', message: errorMessage(deleteError), variant: 'danger' });
    },
  });

  const onAvatarSelected = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.currentTarget.files?.[0];
    event.currentTarget.value = '';
    if (!file) return;

    if (!ALLOWED_AVATAR_TYPES.has(file.type)) {
      toast({ title: 'Choose a JPEG, PNG, or WebP image', variant: 'danger' });
      return;
    }
    if (file.size > MAX_AVATAR_SIZE) {
      toast({ title: 'Image must be 5 MB or smaller', variant: 'danger' });
      return;
    }
    uploadMutation.mutate(file);
  };

  const onSubmit = form.handleSubmit(async (values) => {
    setError(null);
    try {
      await request({
        url: '/auth/change-password',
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

  const isAvatarBusy = uploadMutation.isPending || deleteMutation.isPending;

  return (
    <div className="max-w-2xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-text">My Profile</h1>
        <p className="mt-1 text-sm text-text-muted">Manage your profile photo, account details, and password.</p>
      </div>

      <Card className="flex flex-col gap-5 p-6 sm:flex-row sm:items-center">
        <Avatar src={user?.avatarUrl} name={user?.name} size="lg" className="h-20 w-20 text-xl" />
        <div className="flex-1">
          <h2 className="text-lg font-semibold text-text">Profile photo</h2>
          <p className="mt-1 text-sm text-text-muted">JPEG, PNG, or WebP. Maximum file size: 5 MB.</p>
          <input
            ref={fileInputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            onChange={onAvatarSelected}
            className="hidden"
            aria-label="Choose a profile photo"
          />
          <div className="mt-4 flex flex-wrap gap-2">
            <Button
              type="button"
              variant="outline"
              loading={uploadMutation.isPending}
              disabled={isAvatarBusy}
              onClick={() => fileInputRef.current?.click()}
            >
              Change photo
            </Button>
            {user?.avatarUrl && (
              <Button
                type="button"
                variant="danger"
                loading={deleteMutation.isPending}
                disabled={isAvatarBusy}
                onClick={() => {
                  if (window.confirm('Remove your profile photo?')) deleteMutation.mutate();
                }}
              >
                Delete photo
              </Button>
            )}
          </div>
        </div>
      </Card>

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
