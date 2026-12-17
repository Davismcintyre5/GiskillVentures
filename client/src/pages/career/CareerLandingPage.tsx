import { Navigate, Link } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import { Button, Card } from '@/components/ui';
import { ROUTES } from '@/utils/constants';

export default function CareerLandingPage() {
  const { user } = useAuth();

  if (user?.role === 'career_applicant') {
    return <Navigate to={ROUTES.CAREER_DASHBOARD} replace />;
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 lg:px-8">
      <section className="grid items-center gap-10 md:grid-cols-2">
        <div>
          <p className="text-sm font-semibold uppercase tracking-wide text-accent">Work with us</p>
          <h1 className="mt-3 text-4xl font-bold tracking-tight text-text sm:text-5xl">
            Bring your skills to Giskill Ventures
          </h1>
          <p className="mt-5 max-w-xl text-lg leading-8 text-text-muted">
            Create a profile, share your experience, and submit an application to work with our team.
            You can track each application from your own portal.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link to={ROUTES.CAREER_REGISTER}>
              <Button variant="accent" size="lg">Create an account</Button>
            </Link>
            <Link to={ROUTES.CAREER_LOGIN}>
              <Button variant="outline" size="lg">Sign in</Button>
            </Link>
          </div>
        </div>
        <Card className="p-6 sm:p-8">
          <h2 className="text-xl font-semibold text-text">How it works</h2>
          <ol className="mt-5 space-y-4 text-sm text-text-muted">
            <li><span className="font-semibold text-text">1. Register</span> with your email, phone, and country.</li>
            <li><span className="font-semibold text-text">2. Complete your profile</span> with your skills, profession, photo, and CV.</li>
            <li><span className="font-semibold text-text">3. Submit an application</span> and pay the configured application fee.</li>
            <li><span className="font-semibold text-text">4. Track progress</span> in the Career Portal.</li>
          </ol>
        </Card>
      </section>
    </div>
  );
}
