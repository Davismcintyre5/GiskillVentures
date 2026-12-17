import { useEffect, useRef, useState, type ChangeEvent } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { getCareerProfile, updateCareerProfile, uploadCareerCv } from '@/api/career';
import { request } from '@/api/axios';
import { uploadMyAvatar } from '@/api/public/profile';
import { useAuth } from '@/hooks/useAuth';
import { Alert, Avatar, Badge, Button, Card, FormField, Input, Select, Spinner, Textarea } from '@/components/ui';
import { QUERY_KEYS } from '@/utils/constants';
import { errorMessage } from '@/utils/errorMessage';
import { CAREER_COUNTRY_OPTIONS, isCareerCountryOption } from '@/utils/careerCountries';

const profileSchema = z.object({
  fullName: z.string().trim().min(2, 'Enter your full name').max(120),
  country: z.string().trim().min(2, 'Country is required').max(80),
  otherCountry: z.string().trim().max(80),
  phone: z.string().trim().min(7, 'Enter a valid phone number').max(32),
  profession: z.string().trim().min(1, 'Profession is required').max(120),
  skills: z.string().trim().min(1, 'Add at least one skill'),
  linkedin: z.string(),
  portfolio: z.string(),
  github: z.string(),
}).superRefine((values, context) => {
  if (values.country === 'Other' && values.otherCountry.length < 2) {
    context.addIssue({
      code: z.ZodIssueCode.custom,
      path: ['otherCountry'],
      message: 'Enter your country',
    });
  }
});
type ProfileForm = z.infer<typeof profileSchema>;

const passwordSchema = z.object({
  currentPassword: z.string().min(1, 'Current password is required'),
  newPassword: z.string().min(8, 'Password must be at least 8 characters').max(128),
  confirmPassword: z.string(),
}).refine((value) => value.newPassword === value.confirmPassword, {
  message: "Passwords don't match",
  path: ['confirmPassword'],
});
type PasswordForm = z.infer<typeof passwordSchema>;

const MAX_CV_SIZE = 10 * 1024 * 1024;
const ALLOWED_AVATAR_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);

export default function CareerProfilePage() {
  const queryClient = useQueryClient();
  const { user, updateUser } = useAuth();
  const cvInputRef = useRef<HTMLInputElement>(null);
  const avatarInputRef = useRef<HTMLInputElement>(null);
  const [profileError, setProfileError] = useState<string | null>(null);
  const [passwordError, setPasswordError] = useState<string | null>(null);
  const [passwordSaved, setPasswordSaved] = useState(false);

  const profileQuery = useQuery({
    queryKey: QUERY_KEYS.CAREER_PROFILE,
    queryFn: getCareerProfile,
  });
  const profileForm = useForm<ProfileForm>({
    resolver: zodResolver(profileSchema),
    defaultValues: {
      fullName: '',
      country: '',
      otherCountry: '',
      phone: '',
      profession: '',
      skills: '',
      linkedin: '',
      portfolio: '',
      github: '',
    },
  });
  const passwordForm = useForm<PasswordForm>({ resolver: zodResolver(passwordSchema) });

  useEffect(() => {
    const profile = profileQuery.data;
    if (!profile) return;
    profileForm.reset({
      fullName: profile.fullName,
      country: isCareerCountryOption(profile.country) ? profile.country : 'Other',
      otherCountry: isCareerCountryOption(profile.country) ? '' : profile.country,
      phone: profile.phone,
      profession: profile.profession,
      skills: profile.skills.join(', '),
      linkedin: profile.links.linkedin,
      portfolio: profile.links.portfolio,
      github: profile.links.github,
    });
  }, [profileQuery.data, profileForm]);

  const saveProfileMutation = useMutation({
    mutationFn: updateCareerProfile,
    onSuccess: (profile) => {
      setProfileError(null);
      queryClient.setQueryData(QUERY_KEYS.CAREER_PROFILE, profile);
      updateUser({ name: profile.fullName });
    },
    onError: (saveError) => setProfileError(errorMessage(saveError)),
  });
  const cvMutation = useMutation({
    mutationFn: uploadCareerCv,
    onSuccess: (profile) => {
      queryClient.setQueryData(QUERY_KEYS.CAREER_PROFILE, profile);
      setProfileError(null);
    },
    onError: (uploadError) => setProfileError(errorMessage(uploadError)),
  });
  const avatarMutation = useMutation({
    mutationFn: uploadMyAvatar,
    onSuccess: ({ avatarUrl }) => {
      updateUser({ avatarUrl });
      void queryClient.invalidateQueries({ queryKey: QUERY_KEYS.CAREER_PROFILE });
      setProfileError(null);
    },
    onError: (uploadError) => setProfileError(errorMessage(uploadError)),
  });

  if (profileQuery.isPending) {
    return <div className="flex justify-center py-16"><Spinner size="lg" /></div>;
  }
  if (profileQuery.isError) {
    return <Alert variant="danger" title="Could not load your profile">{errorMessage(profileQuery.error)}</Alert>;
  }

  const profile = profileQuery.data;
  const onProfileSubmit = profileForm.handleSubmit((values) => {
    setProfileError(null);
    saveProfileMutation.mutate({
      fullName: values.fullName,
      country: values.country === 'Other' ? values.otherCountry.trim() : values.country,
      phone: values.phone,
      profession: values.profession,
      skills: [...new Set(values.skills.split(/[,\n]/).map((skill) => skill.trim()).filter(Boolean))],
      links: {
        linkedin: values.linkedin,
        portfolio: values.portfolio,
        github: values.github,
      },
    });
  });

  const onCvSelected = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.currentTarget.files?.[0];
    event.currentTarget.value = '';
    if (!file) return;
    if (file.type && file.type !== 'application/pdf') {
      setProfileError('Choose a PDF file for your CV.');
      return;
    }
    if (!file.name.toLowerCase().endsWith('.pdf') || file.size > MAX_CV_SIZE) {
      setProfileError('CV must be a PDF no larger than 10 MB.');
      return;
    }
    setProfileError(null);
    cvMutation.mutate(file);
  };

  const onAvatarSelected = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.currentTarget.files?.[0];
    event.currentTarget.value = '';
    if (!file) return;
    if (!ALLOWED_AVATAR_TYPES.has(file.type)) {
      setProfileError('Choose a JPEG, PNG, or WebP profile photo.');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setProfileError('Profile photo must be 5 MB or smaller.');
      return;
    }
    setProfileError(null);
    avatarMutation.mutate(file);
  };

  const onPasswordSubmit = passwordForm.handleSubmit(async (values) => {
    setPasswordError(null);
    setPasswordSaved(false);
    try {
      await request({
        url: '/auth/change-password',
        method: 'POST',
        data: {
          currentPassword: values.currentPassword,
          newPassword: values.newPassword,
        },
      });
      passwordForm.reset();
      setPasswordSaved(true);
    } catch (changeError) {
      setPasswordError(errorMessage(changeError));
    }
  });

  return (
    <div className="max-w-3xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-text">Profile</h1>
        <p className="mt-1 text-sm text-text-muted">Keep your details and supporting documents up to date.</p>
      </div>

      <Card className="flex flex-col gap-5 p-6 sm:flex-row sm:items-center">
        <Avatar src={profile.avatarUrl || user?.avatarUrl} name={profile.fullName || user?.name} size="lg" className="h-20 w-20 text-xl" />
        <div className="flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-lg font-semibold text-text">Profile photo</h2>
            <Badge variant={profile.avatarUrl ? 'success' : 'warning'}>{profile.avatarUrl ? 'Added' : 'Required'}</Badge>
          </div>
          <p className="mt-1 text-sm text-text-muted">JPEG, PNG, or WebP. Maximum file size: 5 MB.</p>
          <input
            ref={avatarInputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            className="hidden"
            aria-label="Choose profile photo"
            onChange={onAvatarSelected}
          />
          <Button
            type="button"
            variant="outline"
            className="mt-3"
            loading={avatarMutation.isPending}
            disabled={avatarMutation.isPending}
            onClick={() => avatarInputRef.current?.click()}
          >
            Upload photo
          </Button>
        </div>
      </Card>

      {!profile.isComplete && (
        <Alert variant="warning" title="Profile incomplete">
          Complete these items before submitting an application: {profile.missingFields.join(', ')}.
        </Alert>
      )}
      {profileError && <Alert variant="danger" title="Profile update failed">{profileError}</Alert>}

      <Card className="p-6">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-lg font-semibold text-text">Applicant details</h2>
          <p className="text-sm text-text-muted">Account email: {profile.email}</p>
        </div>
        <form onSubmit={onProfileSubmit} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <FormField label="Full name" htmlFor="fullName" error={profileForm.formState.errors.fullName?.message} required>
              <Input id="fullName" autoComplete="name" {...profileForm.register('fullName')} />
            </FormField>
            <FormField label="Profession" htmlFor="profession" error={profileForm.formState.errors.profession?.message} required>
              <Input id="profession" placeholder="e.g. Software Engineer" {...profileForm.register('profession')} />
            </FormField>
            <FormField label="Country" htmlFor="country" error={profileForm.formState.errors.country?.message} required>
              <Select
                id="country"
                autoComplete="country-name"
                options={CAREER_COUNTRY_OPTIONS}
                placeholder="Choose your country"
                {...profileForm.register('country')}
              />
            </FormField>
            {profileForm.watch('country') === 'Other' && (
              <FormField label="Enter your country" htmlFor="otherCountry" error={profileForm.formState.errors.otherCountry?.message} required>
                <Input id="otherCountry" autoComplete="country-name" {...profileForm.register('otherCountry')} />
              </FormField>
            )}
            <FormField label="Phone number" htmlFor="phone" error={profileForm.formState.errors.phone?.message} required>
              <Input id="phone" type="tel" autoComplete="tel" {...profileForm.register('phone')} />
            </FormField>
          </div>
          <FormField label="Skills" htmlFor="skills" error={profileForm.formState.errors.skills?.message} required>
            <Textarea id="skills" rows={3} placeholder="Separate skills with commas" {...profileForm.register('skills')} />
          </FormField>
          <div className="grid gap-4 sm:grid-cols-2">
            <FormField label="LinkedIn profile (optional)" htmlFor="linkedin">
              <Input id="linkedin" type="url" placeholder="https://" {...profileForm.register('linkedin')} />
            </FormField>
            <FormField label="Portfolio URL (optional)" htmlFor="portfolio">
              <Input id="portfolio" type="url" placeholder="https://" {...profileForm.register('portfolio')} />
            </FormField>
          </div>
          <FormField label="GitHub profile (optional)" htmlFor="github">
            <Input id="github" type="url" placeholder="https://" {...profileForm.register('github')} />
          </FormField>
          <Button type="submit" variant="primary" loading={saveProfileMutation.isPending}>
            Save profile
          </Button>
        </form>
      </Card>

      <Card className="p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold text-text">CV</h2>
            <p className="mt-1 text-sm text-text-muted">Upload a PDF file no larger than 10 MB.</p>
          </div>
          <Badge variant={profile.cv ? 'success' : 'warning'}>{profile.cv ? 'Uploaded' : 'Required'}</Badge>
        </div>
        {profile.cv && (
          <a href={profile.cv.url} target="_blank" rel="noreferrer" className="mt-3 inline-block text-sm font-medium text-accent hover:underline">
            View {profile.cv.filename}
          </a>
        )}
        <input
          ref={cvInputRef}
          type="file"
          accept="application/pdf,.pdf"
          className="hidden"
          aria-label="Choose CV PDF"
          onChange={onCvSelected}
        />
        <div>
          <Button
            type="button"
            variant="outline"
            className="mt-4"
            loading={cvMutation.isPending}
            disabled={cvMutation.isPending}
            onClick={() => cvInputRef.current?.click()}
          >
            {profile.cv ? 'Replace CV' : 'Upload CV'}
          </Button>
        </div>
      </Card>

      <Card className="p-6">
        <h2 className="mb-4 text-lg font-semibold text-text">Change password</h2>
        {passwordError && <Alert variant="danger" title="Could not change password" className="mb-4">{passwordError}</Alert>}
        {passwordSaved && <Alert variant="success" title="Password changed" className="mb-4">Your password was updated.</Alert>}
        <form onSubmit={onPasswordSubmit} className="space-y-4">
          <FormField label="Current password" htmlFor="currentPassword" error={passwordForm.formState.errors.currentPassword?.message} required>
            <Input id="currentPassword" type="password" autoComplete="current-password" {...passwordForm.register('currentPassword')} />
          </FormField>
          <FormField label="New password" htmlFor="newPassword" error={passwordForm.formState.errors.newPassword?.message} required>
            <Input id="newPassword" type="password" autoComplete="new-password" {...passwordForm.register('newPassword')} />
          </FormField>
          <FormField label="Confirm new password" htmlFor="confirmPassword" error={passwordForm.formState.errors.confirmPassword?.message} required>
            <Input id="confirmPassword" type="password" autoComplete="new-password" {...passwordForm.register('confirmPassword')} />
          </FormField>
          <Button type="submit" variant="primary" loading={passwordForm.formState.isSubmitting}>Update password</Button>
        </form>
      </Card>
    </div>
  );
}
