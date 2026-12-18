import { useState, type FormEvent } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useMutation } from '@tanstack/react-query';
import { activateCareerApplicant, resendCareerActivation } from '@/api/career';
import CareerAuthShell from '@/components/career/CareerAuthShell';
import { Alert, Button, FormField, Input } from '@/components/ui';
import { errorMessage } from '@/utils/errorMessage';
import { ROUTES } from '@/utils/constants';

export default function CareerActivatePage() {
  const [searchParams] = useSearchParams();
  const token = searchParams.get('token') || '';
  const [email, setEmail] = useState('');
  const activationMutation = useMutation({ mutationFn: activateCareerApplicant });
  const resendMutation = useMutation({ mutationFn: resendCareerActivation });

  const onResend = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    resendMutation.mutate(email.trim());
  };

  return (
    <CareerAuthShell title="Activate your account" description="Confirm your email to use the Career Portal">
      {activationMutation.data?.activated ? (
        <div className="space-y-5">
          <Alert
            variant={activationMutation.data.welcomeEmailSent ? 'success' : 'warning'}
            title="Your account is active"
          >
            {activationMutation.data.welcomeEmailSent
              ? 'A welcome email has been queued for delivery. You can now sign in.'
              : 'Your account is active, but the welcome email could not be delivered. You can still sign in.'}
          </Alert>
          <Link to={ROUTES.CAREER_LOGIN}>
            <Button variant="primary" className="w-full">Go to sign in</Button>
          </Link>
        </div>
      ) : (
        <div className="space-y-5">
          {token && (
            <div className="space-y-3">
              {activationMutation.isError && (
                <Alert variant="danger" title="Could not activate account">
                  {errorMessage(activationMutation.error)}
                </Alert>
              )}
              <Button
                type="button"
                variant="primary"
                className="w-full"
                loading={activationMutation.isPending}
                onClick={() => activationMutation.mutate(token)}
              >
                Activate account
              </Button>
            </div>
          )}

          <div className="border-t border-border pt-5">
            <h2 className="font-semibold text-text">Need a new activation link?</h2>
            <p className="mt-1 text-sm text-text-muted">
              Enter the email address you registered with. If the account needs activation, we will send a new link.
            </p>
            {resendMutation.isSuccess && (
              <Alert variant="success" title="Check your email" className="mt-4">
                If a Career Portal account needs activation, a new link has been sent.
              </Alert>
            )}
            {resendMutation.isError && (
              <Alert variant="danger" title="Could not request a new link" className="mt-4">
                {errorMessage(resendMutation.error)}
              </Alert>
            )}
            <form onSubmit={onResend} className="mt-4 space-y-4">
              <FormField label="Email address" htmlFor="activation-email" required>
                <Input
                  id="activation-email"
                  type="email"
                  autoComplete="email"
                  required
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                />
              </FormField>
              <Button
                type="submit"
                variant="outline"
                className="w-full"
                loading={resendMutation.isPending}
              >
                Resend activation email
              </Button>
            </form>
          </div>
        </div>
      )}
      <p className="mt-6 text-center text-sm text-text-muted">
        Already activated?{' '}
        <Link to={ROUTES.CAREER_LOGIN} className="font-medium text-accent hover:underline">Sign in</Link>
      </p>
    </CareerAuthShell>
  );
}
