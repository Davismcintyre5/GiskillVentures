import { Route, Navigate } from 'react-router-dom';
import ProtectedRoute from './ProtectedRoute';
import TeacherLayout from '@/layouts/teacher/teacherLayout';
import ComingSoon from './comingSoon';

import TeacherLoginPage from '@/pages/teacher/auth/TeacherLoginPage';
import TeacherForgotPasswordPage from '@/pages/teacher/auth/TeacherForgotPasswordPage';
import TeacherResetPasswordPage from '@/pages/teacher/auth/TeacherResetPasswordPage';
import TeacherChangePasswordPage from '@/pages/teacher/auth/TeacherChangePasswordPage';

export const teacherRoutes = (
  <>
    <Route path="/teacher/auth/login" element={<TeacherLoginPage />} />
    <Route path="/teacher/auth/forgot-password" element={<TeacherForgotPasswordPage />} />
    <Route path="/teacher/auth/reset-password/:token" element={<TeacherResetPasswordPage />} />
    <Route path="/teacher/auth/change-password" element={<TeacherChangePasswordPage />} />

    <Route
      path="/teacher"
      element={<ProtectedRoute allowedRoles={['trainer']} />}
    >
      <Route element={<TeacherLayout />}>
        <Route index element={<Navigate to="dashboard" replace />} />
        
        <Route path="dashboard" element={<ComingSoon title="Trainer Dashboard" />} />
        <Route path="courses" element={<ComingSoon title="My Courses" />} />
        <Route path="courses/:id" element={<ComingSoon title="Course Details" />} />
        <Route path="materials" element={<ComingSoon title="Materials" />} />
        <Route path="live-sessions" element={<ComingSoon title="Live Sessions" />} />
        <Route path="students" element={<ComingSoon title="Trainees" />} />
        <Route path="grading" element={<ComingSoon title="Grading" />} />
        <Route path="notifications" element={<ComingSoon title="Notifications" />} />
        <Route path="profile" element={<ComingSoon title="Profile" />} />
      </Route>
    </Route>
  </>
);