import { useState, useContext } from 'react';
import { isAxiosError } from 'axios';
import { Link, Navigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { registerCareerApplicant } from '@/api/career';
import { AuthContext } from '@/context/AuthContext';
import { Alert, Button, FormField, Input, Select } from '@/components/ui';
import CareerAuthShell from '@/components/career/CareerAuthShell';
import { errorMessage } from '@/utils/errorMessage';
import { ROUTES } from '@/utils/constants';
import { CAREER_COUNTRY_OPTIONS } from '@/utils/careerCountries';

const schema = z.object({
  email: z.string().email('Enter a valid email address'),
  password: z.string().min(8, 'Password must be at least 8 characters').max(128),
  country: z.string().min(1, 'Choose your country'),
  otherCountry: z.string().trim().max(80),
  phone: z.string().trim().min(7, 'Enter a valid phone number').max(32),
}).superRefine((values, context) => {
  if (values.country === 'Other' && values.otherCountry.length < 2) {
    context.addIssue({
      code: z.ZodIssueCode.custom,
      path: ['otherCountry'],
      message: 'Enter your country',
    });
  }
});

type FormValues = z.infer<typeof schema>;

export default function CareerRegisterPage() {
  const { user } = useContext(AuthContext);
  const [error, setError] = useState<string | null>(null);
  const [accountCreated, setAccountCreated] = useState(false);
  const [accountExists, setAccountExists] = useState(false);
  const form = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: { email: '', password: '', country: 'Kenya', otherCountry: '', phone: '' },
  });

  if (user?.role === 'career_applicant') {
    return <Navigate to={ROUTES.CAREER_DASHBOARD} replace />;
  }

  const onSubmit = form.handleSubmit(async (values) => {
    setError(null);
    setAccountCreated(false);
    setAccountExists(false);
    try {
      await registerCareerApplicant({
        ...values,
        country: values.country === 'Other' ? values.otherCountry.trim() : values.country,
      });
      setAccountCreated(true);
    } catch (registerError) {
      const alreadyExists = isAxiosError(registerError) && registerError.response?.status === 409;
      const createdWithoutEmail = isAxiosError(registerError) && registerError.response?.status === 503;
      setAccountExists(alreadyExists);
      setAccountCreated(createdWithoutEmail);
      setError(alreadyExists
        ? 'This email already has an account. Sign in if it is your Career Portal account, or use a different email.'
        : errorMessage(registerError));
    }
  });

  return (
    <CareerAuthShell title="Create your account" description="Start your Career Portal profile">
      {accountCreated ? (
        <Alert variant="warning" title="Account created" className="mb-5">
          {error || 'Check your email and follow the activation link before signing in.'}
          <Link to={ROUTES.CAREER_ACTIVATE} className="ml-1 font-semibold underline">
            Resend activation email
          </Link>
        </Alert>
      ) : error && (
        <Alert
          variant={accountExists ? 'warning' : 'danger'}
          title={accountExists ? 'Account already exists' : 'Registration failed'}
          className="mb-5"
        >
          {error}
        {accountExists && (
            <Link to={ROUTES.CAREER_LOGIN} className="ml-1 font-semibold underline">Sign in</Link>
          )}
        </Alert>
      )}
      {!accountCreated && <form onSubmit={onSubmit} className="space-y-4">
        <FormField label="Email address" htmlFor="email" error={form.formState.errors.email?.message} required>
          <Input id="email" type="email" autoComplete="email" {...form.register('email')} />
        </FormField>
        <FormField label="Country" htmlFor="country" error={form.formState.errors.country?.message} required>
          <Select
            id="country"
            autoComplete="country-name"
            options={CAREER_COUNTRY_OPTIONS}
            placeholder="Choose your country"
            {...form.register('country')}
          />
        </FormField>
        {form.watch('country') === 'Other' && (
          <FormField label="Enter your country" htmlFor="otherCountry" error={form.formState.errors.otherCountry?.message} required>
            <Input id="otherCountry" autoComplete="country-name" {...form.register('otherCountry')} />
          </FormField>
        )}
        <FormField label="Phone number" htmlFor="phone" error={form.formState.errors.phone?.message} required>
          <Input id="phone" type="tel" autoComplete="tel" placeholder="+254 7XX XXX XXX" {...form.register('phone')} />
        </FormField>
        <FormField label="Password" htmlFor="password" error={form.formState.errors.password?.message} required>
          <Input id="password" type="password" autoComplete="new-password" {...form.register('password')} />
        </FormField>
        <Button type="submit" variant="primary" size="lg" className="w-full" loading={form.formState.isSubmitting}>
          Create account
        </Button>
      </form>}
      <p className="mt-6 text-center text-sm text-text-muted">
        Already registered?{' '}
        <Link to={ROUTES.CAREER_LOGIN} className="font-medium text-accent hover:underline">Sign in</Link>
      </p>
    </CareerAuthShell>
  );
}
