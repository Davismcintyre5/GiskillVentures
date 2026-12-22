import { Route, Navigate } from 'react-router-dom';
import ProtectedRoute from './ProtectedRoute';
import AppLayout from '@/layouts/app/appLayout';

import SchoolLoginPage from '@/pages/school/auth/SchoolLoginPage';
import SchoolForgotPasswordPage from '@/pages/school/auth/SchoolForgotPasswordPage';
import SchoolResetPasswordPage from '@/pages/school/auth/SchoolResetPasswordPage';
import SchoolChangePasswordPage from '@/pages/school/auth/SchoolChangePasswordPage';

import DashboardPage from '@/pages/school/dashboard/DashboardPage';
import AnalyticsPage from '@/pages/school/analytics/AnalyticsPage';
import CoursesManagementPage from '@/pages/school/courses/CoursesManagementPage';
import PaymentMethodsPage from '@/pages/school/payments/PaymentMethodsPage';
import WebsiteContentPage from '@/pages/school/website/WebsiteContentPage';
import SettingsPage from '@/pages/school/settings/SettingsPage';
import ProfilePage from '@/pages/school/profile/ProfilePage';
import StaffPage from '@/pages/school/staff/StaffPage';
import BackupPage from '@/pages/school/system/backup/BackupPage';
import LegalPage from '@/pages/school/system/legal/LegalPage';
import HealthPage from '@/pages/school/system/health/HealthPage';
import TraineesPage from '@/pages/school/trainees/TraineesPage';
import CreateTraineePage from '@/pages/school/trainees/CreateTraineePage';
import TraineeDetailPage from '@/pages/school/trainees/TraineeDetailPage';
import EditTraineePage from '@/pages/school/trainees/EditTraineePage';
import ApplicantsPage from '@/pages/school/applicants/ApplicantsPage';
import FeesPage from '@/pages/school/fees/FeesPage';
import AssessmentsPage from '@/pages/school/assessments/AssessmentsPage';
import CertificatesPage from '@/pages/school/certificates/CertificatesPage';
import ServicesManagementPage from '@/pages/school/services/ServicesManagementPage';
import ServiceRequestsPage from '@/pages/school/services/ServiceRequestsPage';
import ServiceEarningsPage from '@/pages/school/services/ServiceEarningsPage';
import AssignedServiceWorkPage from '@/pages/school/services/AssignedServiceWorkPage';
import CareerRequestsPage from '@/pages/school/career/CareerRequestsPage';
import CareerBidsPage from '@/pages/school/career/CareerBidsPage';
import StudyAbroadMessagesPage from '@/pages/school/studyAbroad/StudyAbroadMessagesPage';
import SponsorshipsPage from '@/pages/school/sponsorships/SponsorshipsPage';

export const schoolRoutes = (
  <>
    <Route path="/school/auth/login" element={<SchoolLoginPage />} />
    <Route path="/school/auth/forgot-password" element={<SchoolForgotPasswordPage />} />
    <Route path="/school/auth/reset-password/:token" element={<SchoolResetPasswordPage />} />
    <Route path="/school/auth/change-password" element={<SchoolChangePasswordPage />} />

    <Route
      path="/school"
      element={<ProtectedRoute allowedRoles={['super_admin', 'admin', 'accountant']} />}
    >
      <Route element={<AppLayout />}>
        <Route index element={<Navigate to="dashboard" replace />} />

        <Route path="dashboard" element={<DashboardPage />} />
        <Route path="settings" element={<SettingsPage />} />
        <Route path="profile" element={<ProfilePage />} />
        <Route path="staff" element={<StaffPage />} />

        <Route path="health" element={<HealthPage />} />
        <Route path="backup" element={<BackupPage />} />
        <Route path="legal" element={<LegalPage />} />

        <Route path="payment-methods" element={<PaymentMethodsPage />} />

        <Route path="trainees" element={<TraineesPage />} />
        <Route path="trainees/new" element={<CreateTraineePage />} />
        <Route path="trainees/:id" element={<TraineeDetailPage />} />
        <Route path="trainees/:id/edit" element={<EditTraineePage />} />

        <Route path="applicants" element={<ApplicantsPage />} />
        <Route path="fees" element={<FeesPage />} />
        <Route path="assessments" element={<AssessmentsPage />} />
        <Route path="certificates" element={<CertificatesPage />} />
        <Route path="analytics" element={<AnalyticsPage />} />
        <Route path="assigned-services" element={<AssignedServiceWorkPage portal="school" />} />

        <Route element={<ProtectedRoute allowedRoles={['super_admin', 'admin']} />}>
          <Route path="courses" element={<CoursesManagementPage />} />
          <Route path="website-content" element={<WebsiteContentPage />} />
          <Route path="services" element={<ServicesManagementPage />} />
          <Route path="service-requests" element={<ServiceRequestsPage />} />
          <Route path="service-earnings" element={<ServiceEarningsPage />} />
          <Route path="career-requests" element={<CareerRequestsPage />} />
          <Route path="career-bids" element={<CareerBidsPage />} />
          <Route path="study-abroad" element={<StudyAbroadMessagesPage />} />
          <Route path="sponsorships" element={<SponsorshipsPage />} />
        </Route>
      </Route>
    </Route>
  </>
);