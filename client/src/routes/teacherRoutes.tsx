import { Route, Outlet } from 'react-router-dom';
import ProtectedRoute from './ProtectedRoute';
import ComingSoon from './comingSoon';
import ResponsiveLayout from '@/layouts/responsiveLayout';

const PlaceholderLayout = () => (
  <ResponsiveLayout>
    <Outlet />
  </ResponsiveLayout>
);

export const teacherRoutes = (
  <>
    <Route path="/teacher/auth/login" element={<ComingSoon title="Teacher login" showBackHome={false} />} />
    <Route path="/teacher/auth/forgot-password" element={<ComingSoon title="Forgot password" showBackHome={false} />} />
    <Route path="/teacher/auth/reset-password/:token" element={<ComingSoon title="Reset password" showBackHome={false} />} />
    <Route path="/teacher/auth/change-password" element={<ComingSoon title="Change password" showBackHome={false} />} />

    <Route
      path="/teacher"
      element={<ProtectedRoute allowedRoles={['trainer']} />}
    >
      <Route element={<PlaceholderLayout />}>
        <Route path="dashboard" element={<ComingSoon title="Trainer dashboard" />} />
        <Route path="courses" element={<ComingSoon title="My courses" />} />
        <Route path="courses/:id" element={<ComingSoon title="Course details" />} />
        <Route path="materials" element={<ComingSoon title="Materials" />} />
        <Route path="live-sessions" element={<ComingSoon title="Live sessions" />} />
        <Route path="trainees" element={<ComingSoon title="Trainees" />} />
        <Route path="grading" element={<ComingSoon title="Grading" />} />
        <Route path="notifications" element={<ComingSoon title="Notifications" />} />
        <Route path="profile" element={<ComingSoon title="Profile" />} />
      </Route>
    </Route>
  </>
);