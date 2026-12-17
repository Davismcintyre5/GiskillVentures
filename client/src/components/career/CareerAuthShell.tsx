import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { Card, Logo } from '@/components/ui';
import { ROUTES } from '@/utils/constants';

type Props = {
  title: string;
  description: string;
  children: ReactNode;
};

export default function CareerAuthShell({ title, description, children }: Props) {
  return (
    <div className="flex min-h-screen items-center justify-center bg-surface-muted px-4 py-12">
      <Card className="w-full max-w-md p-8">
        <div className="mb-8 flex flex-col items-center text-center">
          <Link to={ROUTES.CAREER_HOME} aria-label="Career portal home">
            <Logo height={48} className="mb-4" />
          </Link>
          <h1 className="text-2xl font-bold text-text">{title}</h1>
          <p className="mt-1 text-sm text-text-muted">{description}</p>
        </div>
        {children}
      </Card>
    </div>
  );
}
