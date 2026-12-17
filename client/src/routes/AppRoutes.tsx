import { Routes, Route, useLocation } from 'react-router-dom';
import { useContext } from 'react';
import { publicRoutes } from './publicRoutes';
import { schoolRoutes } from './schoolRoutes';
import { teacherRoutes } from './teacherRoutes';
import { traineeRoutes } from './traineeRoutes';
import { careerRoutes } from './careerRoutes';
import ComingSoon from './comingSoon';
import { MaintenanceContext } from '@/context/MaintenanceContext';
import { MaintenanceOverlay } from '@/components/public/maintenanceOverlay';
import { Spinner } from '@/components/ui';
import type { Role } from '@/utils/constants';

export const getDefaultRoute = (role: Role): string => {
  switch (role) {
    case 'super_admin':
    case 'admin':
      return '/school/dashboard';
    case 'accountant':
      return '/school/fees';
    case 'trainer':
      return '/teacher/dashboard';
    case 'trainee':
      return '/trainee/dashboard';
    case 'career_applicant':
      return '/career/dashboard';
    default:
      return '/';
  }
};

export default function AppRoutes() {
  const { isDown, flags, isLoading } = useContext(MaintenanceContext);
  const location = useLocation();

  const isSchoolRoute =
    location.pathname === '/school' ||
    location.pathname.startsWith('/school/');
  const isStaffRoute =
    location.pathname === '/teacher' ||
    location.pathname.startsWith('/teacher/');
  const isTraineeRoute =
    location.pathname === '/trainee' ||
    location.pathname.startsWith('/trainee/');
  const surface = isStaffRoute ? 'staff' : isTraineeRoute ? 'trainee' : 'web';

  if (isLoading && !isSchoolRoute) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-surface">
        <Spinner size="lg" />
      </div>
    );
  }

  if (!isSchoolRoute && isDown(surface)) {
    return <MaintenanceOverlay message={flags?.message} />;
  }

  return (
    <Routes>
      {publicRoutes}
      {schoolRoutes}
      {teacherRoutes}
      {traineeRoutes}
      {careerRoutes}
      <Route path="*" element={<ComingSoon title="Page not found" />} />
    </Routes>
  );
}