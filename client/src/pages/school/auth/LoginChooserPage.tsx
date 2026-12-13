import { useContext } from 'react';
import { Link, Navigate } from 'react-router-dom';
import { Card, Button } from '@/components/ui';
import { useSchool } from '@/hooks/useSchool';
import { AuthContext } from '@/context/AuthContext';
import { ROUTES } from '@/utils/constants';

const PORTALS = [
  {
    title: 'Trainee',
    description: 'Access your courses, progress, and certificates.',
    to: ROUTES.TRAINEE_LOGIN,
    accent: true,
  },
  {
    title: 'Trainer',
    description: 'Manage your courses, materials, and trainee submissions.',
    to: ROUTES.TEACHER_LOGIN,
  },
  {
    title: 'Admin',
    description: 'Manage the school — courses, trainees, staff, payments.',
    to: ROUTES.SCHOOL_LOGIN,
  },
];

export default function LoginChooserPage() {
  const { school } = useSchool();
  const { user, getDefaultRoute } = useContext(AuthContext);

  if (user) {
    return <Navigate to={getDefaultRoute(user.role)} replace />;
  }

  return (
    <section className="bg-surface py-16 sm:py-24">
      <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
        <div className="mb-10 text-center">
          <h1 className="mb-3 text-3xl font-bold tracking-tight text-text">Log in</h1>
          <p className="text-base text-text-muted">
            Choose your portal to continue {school ? `to ${school.name}` : ''}.
          </p>
        </div>
        <div className="grid gap-6 sm:grid-cols-3">
          {PORTALS.map((p) => (
            <Card key={p.title} className="flex flex-col">
              <h2 className="mb-2 text-lg font-semibold text-text">{p.title}</h2>
              <p className="mb-4 flex-1 text-sm text-text-muted">{p.description}</p>
              <Link to={p.to}>
                <Button variant={p.accent ? 'accent' : 'primary'} size="md" className="w-full">
                  Continue
                </Button>
              </Link>
            </Card>
          ))}
        </div>
      </div>
    </section>
  );
}