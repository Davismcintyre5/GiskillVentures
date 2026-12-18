import { lazy, Suspense } from 'react';
import { Route } from 'react-router-dom';
import ProtectedRoute from './ProtectedRoute';
import CareerLayout from '@/layouts/career/CareerLayout';
import CareerLoginPage from '@/pages/career/CareerLoginPage';
import CareerRegisterPage from '@/pages/career/CareerRegisterPage';
import CareerActivatePage from '@/pages/career/CareerActivatePage';
import CareerForgotPasswordPage from '@/pages/career/CareerForgotPasswordPage';
import CareerResetPasswordPage from '@/pages/career/CareerResetPasswordPage';
import CareerDashboardPage from '@/pages/career/CareerDashboardPage';
import CareerApplicationsPage from '@/pages/career/CareerApplicationsPage';
import CareerNewApplicationPage from '@/pages/career/CareerNewApplicationPage';
import CareerProfilePage from '@/pages/career/CareerProfilePage';
import CareerPaymentReturnPage from '@/pages/career/CareerPaymentReturnPage';
import CareerOpportunitiesPage from '@/pages/career/CareerOpportunitiesPage';
import CareerBidsPortalPage from '@/pages/career/CareerBidsPortalPage';
import CareerPayoutsPage from '@/pages/career/CareerPayoutsPage';
import { Spinner } from '@/components/ui';
import { ROUTES } from '@/utils/constants';

const LiveSessionRoomPage = lazy(() => import('@/pages/liveSessions/LiveSessionRoomPage'));

export const careerRoutes = (
  <>
    <Route path={ROUTES.CAREER_LOGIN} element={<CareerLoginPage />} />
    <Route path={ROUTES.CAREER_REGISTER} element={<CareerRegisterPage />} />
    <Route path={ROUTES.CAREER_ACTIVATE} element={<CareerActivatePage />} />
    <Route path={ROUTES.CAREER_FORGOT} element={<CareerForgotPasswordPage />} />
    <Route path="/career/reset-password/:token" element={<CareerResetPasswordPage />} />

    <Route path="/career" element={<ProtectedRoute allowedRoles={['career_applicant']} loginRoute={ROUTES.CAREER_LOGIN} />}>
      <Route element={<CareerLayout />}>
        <Route path="dashboard" element={<CareerDashboardPage />} />
        <Route path="opportunities" element={<CareerOpportunitiesPage />} />
        <Route path="bids" element={<CareerBidsPortalPage />} />
        <Route path="payouts" element={<CareerPayoutsPage />} />
        <Route path="applications" element={<CareerApplicationsPage />} />
        <Route path="applications/new" element={<CareerNewApplicationPage />} />
        <Route path="profile" element={<CareerProfilePage />} />
        <Route path="payment/return" element={<CareerPaymentReturnPage />} />
        <Route path="live-sessions/:sessionId" element={
          <Suspense fallback={<div className="flex justify-center py-16"><Spinner size="lg" /></div>}>
            <LiveSessionRoomPage role="career" />
          </Suspense>
        } />
      </Route>
    </Route>
  </>
);
