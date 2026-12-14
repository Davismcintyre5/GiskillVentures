import { Route, Navigate } from 'react-router-dom';
import ProtectedRoute from './ProtectedRoute';
import StudentLayout from '@/layouts/student/studentLayout';
import ComingSoon from './comingSoon';

import TraineeLoginPage from '@/pages/student/auth/TraineeLoginPage';
import TraineeRegisterPage from '@/pages/student/auth/TraineeRegisterPage';
import TraineeForgotPasswordPage from '@/pages/student/auth/TraineeForgotPasswordPage';
import TraineeResetPasswordPage from '@/pages/student/auth/TraineeResetPasswordPage';
import TraineeChangePasswordPage from '@/pages/student/auth/TraineeChangePasswordPage';

import TraineeDashboardPage from '@/pages/student/dashboard/TraineeDashboardPage';
import TraineeProfilePage from '@/pages/student/profile/TraineeProfilePage';
import TraineeCoursesPage from '@/pages/student/courses/TraineeCoursesPage';
import TraineeCourseDetailPage from '@/pages/student/courses/TraineeCourseDetailPage';
import TraineeNotificationsPage from '@/pages/student/notifications/TraineeNotificationsPage';

export const traineeRoutes = (
  <>
    <Route path="/trainee/auth/login" element={<TraineeLoginPage />} />
    <Route path="/trainee/auth/register" element={<TraineeRegisterPage />} />
    <Route path="/trainee/auth/forgot-password" element={<TraineeForgotPasswordPage />} />
    <Route path="/trainee/auth/reset-password/:token" element={<TraineeResetPasswordPage />} />
    <Route path="/trainee/auth/change-password" element={<TraineeChangePasswordPage />} />

    <Route
      path="/trainee"
      element={<ProtectedRoute allowedRoles={['trainee']} />}
    >
      <Route element={<StudentLayout />}>
        <Route index element={<Navigate to="dashboard" replace />} />
        
        <Route path="dashboard" element={<TraineeDashboardPage />} />
        <Route path="profile" element={<TraineeProfilePage />} />
        
        <Route path="courses" element={<TraineeCoursesPage />} />
        <Route path="courses/:id" element={<TraineeCourseDetailPage />} />
        <Route path="courses/:id/lessons/:lessonId" element={<ComingSoon title="Lesson" />} />
        <Route path="courses/:id/quizzes/:quizId" element={<ComingSoon title="Quiz" />} />
        <Route path="courses/:id/assignments/:assignmentId" element={<ComingSoon title="Assignment" />} />
        <Route path="progress" element={<ComingSoon title="Progress" />} />
        <Route path="live-sessions" element={<ComingSoon title="Live Sessions" />} />
        <Route path="results" element={<ComingSoon title="Results" />} />
        <Route path="certificates" element={<ComingSoon title="Certificates" />} />
        <Route path="payments" element={<ComingSoon title="Payments" />} />
        <Route path="notifications" element={<TraineeNotificationsPage />} />
      </Route>
    </Route>
  </>
);