import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { createCareerApplication, getCareerProfile, getCareerSettings } from '@/api/career';
import { Alert, Button, Card, FormField, Spinner, Textarea } from '@/components/ui';
import { QUERY_KEYS, ROUTES } from '@/utils/constants';
import { errorMessage } from '@/utils/errorMessage';

const schema = z.object({ message: z.string().max(4000, 'Maximum 4000 characters') });
type FormValues = z.infer<typeof schema>;

const formatAmount = (minor: number, currency: string) => new Intl.NumberFormat(undefined, {
  style: 'currency',
  currency,
}).format(minor / 100);

export default function CareerNewApplicationPage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [error, setError] = useState<string | null>(null);
  const profileQuery = useQuery({
    queryKey: QUERY_KEYS.CAREER_PROFILE,
    queryFn: getCareerProfile,
  });
  const settingsQuery = useQuery({
    queryKey: QUERY_KEYS.CAREER_PORTAL_SETTINGS,
    queryFn: getCareerSettings,
  });
  const form = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: { message: '' },
  });
  const applicationMutation = useMutation({
    mutationFn: createCareerApplication,
    onSuccess: ({ checkout }) => {
      setError(null);
      void queryClient.invalidateQueries({ queryKey: QUERY_KEYS.CAREER_APPLICATIONS_LIST });
      if (checkout.authorizationUrl) {
        window.location.assign(checkout.authorizationUrl);
        return;
      }
      navigate(ROUTES.CAREER_APPLICATIONS);
    },
    onError: (applicationError) => {
      setError(errorMessage(applicationError));
      void queryClient.invalidateQueries({ queryKey: QUERY_KEYS.CAREER_APPLICATIONS_LIST });
    },
  });

  if (profileQuery.isPending || settingsQuery.isPending) {
    return <div className="flex justify-center py-16"><Spinner size="lg" /></div>;
  }
  if (profileQuery.isError || settingsQuery.isError) {
    return <Alert variant="danger" title="Could not prepare your application">
      {errorMessage(profileQuery.error || settingsQuery.error)}
    </Alert>;
  }

  const profile = profileQuery.data;
  const settings = settingsQuery.data;
  const isKenyan = ['kenya', 'ke', 'republic of kenya'].includes(profile.country.trim().toLowerCase());
  const feeMinor = isKenyan
    ? settings.applicationFeeKes * 100
    : Math.round((settings.applicationFeeKes / settings.exchangeRateUsdToKes) * 100);
  const feeCurrency = isKenyan ? 'KES' : 'USD';

  const onSubmit = form.handleSubmit(({ message }) => {
    setError(null);
    applicationMutation.mutate(message);
  });

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-text">New application</h1>
        <p className="mt-1 text-sm text-text-muted">Submit a general application to work with Giskill Ventures.</p>
      </div>

      {!profile.isComplete && (
        <Alert variant="warning" title="Complete your profile first">
          <p>Before applying, add: {profile.missingFields.join(', ')}.</p>
          <Link to={ROUTES.CAREER_PROFILE} className="mt-2 inline-block font-semibold underline">
            Go to profile
          </Link>
        </Alert>
      )}

      {settings.applicationFeeKes <= 0 && (
        <Alert variant="warning" title="Applications are not open yet">
          The application fee has not been configured. Please check back later.
        </Alert>
      )}
      {!isKenyan && settings.exchangeRateUsdToKes <= 0 && (
        <Alert variant="warning" title="International payments are not configured">
          The USD conversion rate is not available. Please contact the team.
        </Alert>
      )}
      {error && (
        <Alert variant="danger" title="Could not start application">
          {error}
          <span className="ml-1">If your application was saved, you can retry its payment from </span>
          <Link to={ROUTES.CAREER_APPLICATIONS} className="font-semibold underline">My Applications</Link>.
        </Alert>
      )}

      <Card className="p-6">
        <h2 className="text-lg font-semibold text-text">Application fee</h2>
        <p className="mt-2 text-2xl font-bold text-text">
          {settings.applicationFeeKes > 0 && (isKenyan || settings.exchangeRateUsdToKes > 0)
            ? formatAmount(feeMinor, feeCurrency)
            : 'Unavailable'}
        </p>
        <p className="mt-1 text-sm text-text-muted">
          {isKenyan ? 'Pay securely with M-Pesa.' : 'Pay securely with Paystack.'}
          {' '}The fee applies to each application.
        </p>
      </Card>

      <Card className="p-6">
        <form onSubmit={onSubmit} className="space-y-5">
          <FormField label="Message to the team" htmlFor="message" error={form.formState.errors.message?.message}>
            <Textarea
              id="message"
              rows={7}
              placeholder="Tell us briefly about the kind of work you are interested in."
              {...form.register('message')}
            />
          </FormField>
          <div className="flex flex-wrap justify-end gap-3">
            <Link to={ROUTES.CAREER_APPLICATIONS}>
              <Button type="button" variant="outline">Cancel</Button>
            </Link>
            <Button
              type="submit"
              variant="primary"
              loading={applicationMutation.isPending}
              disabled={!profile.isComplete || settings.applicationFeeKes <= 0 || (!isKenyan && settings.exchangeRateUsdToKes <= 0)}
            >
              Continue to payment
            </Button>
          </div>
        </form>
      </Card>
    </div>
  );
}
