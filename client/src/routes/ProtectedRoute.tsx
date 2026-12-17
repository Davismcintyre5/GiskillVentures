import { useContext } from 'react';
import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { AuthContext } from '@/context/AuthContext';
import { Spinner } from '@/components/ui';
import { ROUTES, type Role } from '@/utils/constants';

interface ProtectedRouteProps {
  allowedRoles: Role[];
  loginRoute?: string;
}

const LOGIN_BY_ROLE: Record<Role, string> = {
  super_admin: ROUTES.SCHOOL_LOGIN,
  admin: ROUTES.SCHOOL_LOGIN,
  accountant: ROUTES.SCHOOL_LOGIN,
  trainer: ROUTES.TEACHER_LOGIN,
  trainee: ROUTES.TRAINEE_LOGIN,
  career_applicant: ROUTES.CAREER_LOGIN,
};

export const ProtectedRoute = ({ allowedRoles, loginRoute }: ProtectedRouteProps) => {
  const { user, isLoading, getDefaultRoute } = useContext(AuthContext);
  const location = useLocation();

  if (isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-surface">
        <Spinner size="lg" />
      </div>
    );
  }

  if (!user) {
    const login = loginRoute || LOGIN_BY_ROLE[allowedRoles[0]] || ROUTES.SCHOOL_LOGIN;
    return <Navigate to={login} state={{ from: location }} replace />;
  }

  if (!allowedRoles.includes(user.role)) {
    return <Navigate to={getDefaultRoute(user.role)} replace />;
  }

  return <Outlet />;
};

export default ProtectedRoute;