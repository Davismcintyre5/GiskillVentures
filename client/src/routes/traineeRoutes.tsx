import { Route, Outlet } from 'react-router-dom';
import ProtectedRoute from './ProtectedRoute';
import ComingSoon from './comingSoon';
import ResponsiveLayout from '@/layouts/responsiveLayout';

const PlaceholderLayout = () => (
  <ResponsiveLayout>
    <Outlet />
  </ResponsiveLayout>
);

export const traineeRoutes = (
  <>
    <Route path="/trainee/auth/login" element={<ComingSoon title="Trainee login" showBackHome={false} />} />
    <Route path="/trainee/auth/register" element={<ComingSoon title="Register" showBackHome={false} />} />
    <Route path="/trainee/auth/forgot-password" element={<ComingSoon title="Forgot password" showBackHome={false} />} />
    <Route path="/trainee/auth/reset-password/:token" element={<ComingSoon title="Reset password" showBackHome={false} />} />
    <Route path="/trainee/auth/change-password" element={<ComingSoon title="Change password" showBackHome={false} />} />

    <Route
      path="/trainee"
      element={<ProtectedRoute allowedRoles={['trainee']} />}
    >
      <Route element={<PlaceholderLayout />}>
        <Route path="dashboard" element={<ComingSoon title="Trainee dashboard" />} />
        <Route path="courses" element={<ComingSoon title="My courses" />} />
        <Route path="courses/:id" element={<ComingSoon title="Course" />} />
        <Route path="courses/:id/lessons/:lessonId" element={<ComingSoon title="Lesson" />} />
        <Route path="courses/:id/quizzes/:quizId" element={<ComingSoon title="Quiz" />} />
        <Route path="courses/:id/assignments/:assignmentId" element={<ComingSoon title="Assignment" />} />
        <Route path="progress" element={<ComingSoon title="Progress" />} />
        <Route path="live-sessions" element={<ComingSoon title="Live sessions" />} />
        <Route path="results" element={<ComingSoon title="Results" />} />
        <Route path="certificates" element={<ComingSoon title="Certificates" />} />
        <Route path="payments" element={<ComingSoon title="Payments" />} />
        <Route path="notifications" element={<ComingSoon title="Notifications" />} />
        <Route path="profile" element={<ComingSoon title="Profile" />} />
      </Route>
    </Route>
  </>
);