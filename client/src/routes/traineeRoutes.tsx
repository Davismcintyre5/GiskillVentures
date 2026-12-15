import { lazy, Suspense } from 'react';
import { Route, Navigate } from 'react-router-dom';
import ProtectedRoute from './ProtectedRoute';
import StudentLayout from '@/layouts/student/studentLayout';
import { Spinner } from '@/components/ui';

import TraineeLoginPage from '@/pages/student/auth/TraineeLoginPage';
import TraineeRegisterPage from '@/pages/student/auth/TraineeRegisterPage';
import TraineeForgotPasswordPage from '@/pages/student/auth/TraineeForgotPasswordPage';
import TraineeResetPasswordPage from '@/pages/student/auth/TraineeResetPasswordPage';
import TraineeChangePasswordPage from '@/pages/student/auth/TraineeChangePasswordPage';

import TraineeDashboardPage from '@/pages/student/dashboard/TraineeDashboardPage';
import TraineeProfilePage from '@/pages/student/profile/TraineeProfilePage';
import MyCoursesPage from '@/pages/student/courses/MyCoursesPage';
import CourseViewPage from '@/pages/student/courses/CourseViewPage';
import TraineeLessonPage from '@/pages/student/courses/TraineeLessonPage';
import TraineePaymentsPage from '@/pages/student/payments/TraineePaymentsPage';
import TraineeNotificationsPage from '@/pages/student/notifications/TraineeNotificationsPage';
import ProgressPage from '@/pages/student/progress/ProgressPage';
import ResultsPage from '@/pages/student/results/ResultsPage';
import MyCertificatesPage from '@/pages/student/certificates/MyCertificatesPage';
import TraineeWorkPage from '@/pages/student/work/TraineeWorkPage';
import StudyMaterialsPage from '@/pages/student/materials/StudyMaterialsPage';
import LiveSessionsPage from '@/pages/liveSessions/LiveSessionsPage';

const LiveSessionRoomPage = lazy(() => import('@/pages/liveSessions/LiveSessionRoomPage'));

export const traineeRoutes = (
  <>
    <Route path="/trainee/auth/login" element={<TraineeLoginPage />} />
    <Route path="/trainee/auth/register" element={<TraineeRegisterPage />} />
    <Route path="/trainee/auth/forgot-password" element={<TraineeForgotPasswordPage />} />
    <Route path="/trainee/auth/reset-password/:token" element={<TraineeResetPasswordPage />} />
    <Route path="/trainee/auth/change-password" element={<TraineeChangePasswordPage />} />

    <Route path="/trainee" element={<ProtectedRoute allowedRoles={['trainee']} />}>
      <Route element={<StudentLayout />}>
        <Route index element={<Navigate to="dashboard" replace />} />

        <Route path="dashboard" element={<TraineeDashboardPage />} />
        <Route path="profile" element={<TraineeProfilePage />} />
        <Route path="courses" element={<MyCoursesPage />} />
        <Route path="courses/:id" element={<CourseViewPage />} />
        <Route path="courses/:id/lessons/:lessonId" element={<TraineeLessonPage />} />
        <Route path="live-sessions" element={<LiveSessionsPage role="trainee" />} />
        <Route path="live-sessions/:sessionId" element={
          <Suspense fallback={<div className="flex justify-center py-16"><Spinner size="lg" /></div>}>
            <LiveSessionRoomPage role="trainee" />
          </Suspense>
        } />
        <Route path="payments" element={<TraineePaymentsPage />} />
        <Route path="notifications" element={<TraineeNotificationsPage />} />
        <Route path="progress" element={<ProgressPage />} />
        <Route path="assignments-quizzes" element={<TraineeWorkPage />} />
        <Route path="materials" element={<StudyMaterialsPage />} />
        <Route path="work" element={<Navigate to="/trainee/assignments-quizzes" replace />} />
        <Route path="results" element={<ResultsPage />} />
        <Route path="certificates" element={<MyCertificatesPage />} />
      </Route>
    </Route>
  </>
);