import { Route, Navigate } from 'react-router-dom';
import ProtectedRoute from './ProtectedRoute';
import TeacherLayout from '@/layouts/teacher/teacherLayout';
import ComingSoon from './comingSoon';

import TeacherLoginPage from '@/pages/teacher/auth/TeacherLoginPage';
import TeacherForgotPasswordPage from '@/pages/teacher/auth/TeacherForgotPasswordPage';
import TeacherResetPasswordPage from '@/pages/teacher/auth/TeacherResetPasswordPage';
import TeacherChangePasswordPage from '@/pages/teacher/auth/TeacherChangePasswordPage';

import TeacherDashboardPage from '@/pages/teacher/dashboard/TeacherDashboardPage';
import TeacherProfilePage from '@/pages/teacher/profile/TeacherProfilePage';
import TeacherCoursesPage from '@/pages/teacher/courses/TeacherCoursesPage';
import TeacherCourseDetailPage from '@/pages/teacher/courses/TeacherCourseDetailPage';
import TeacherModulesPage from '@/pages/teacher/courses/TeacherModulesPage';
import TeacherLessonsPage from '@/pages/teacher/courses/TeacherLessonsPage';
import TeacherStudentsPage from '@/pages/teacher/students/TeacherStudentsPage';
import TeacherAssessmentsPage from '@/pages/teacher/assessments/TeacherAssessmentsPage';
import TeacherWorkPage from '@/pages/teacher/work/TeacherWorkPage';
import TeacherNotificationsPage from '@/pages/teacher/notifications/TeacherNotificationsPage';
import TeacherMaterialsPage from '@/pages/teacher/materials/TeacherMaterialsPage';

export const teacherRoutes = (
  <>
    <Route path="/teacher/auth/login" element={<TeacherLoginPage />} />
    <Route path="/teacher/auth/forgot-password" element={<TeacherForgotPasswordPage />} />
    <Route path="/teacher/auth/reset-password/:token" element={<TeacherResetPasswordPage />} />
    <Route path="/teacher/auth/change-password" element={<TeacherChangePasswordPage />} />

    <Route path="/teacher" element={<ProtectedRoute allowedRoles={['trainer']} />}>
      <Route element={<TeacherLayout />}>
        <Route index element={<Navigate to="dashboard" replace />} />

        <Route path="dashboard" element={<TeacherDashboardPage />} />
        <Route path="profile" element={<TeacherProfilePage />} />
        <Route path="courses" element={<TeacherCoursesPage />} />
        <Route path="courses/:id" element={<TeacherCourseDetailPage />} />
        <Route path="courses/:id/modules" element={<TeacherModulesPage />} />
        <Route path="courses/:id/modules/:moduleId/lessons" element={<TeacherLessonsPage />} />
        <Route path="students" element={<TeacherStudentsPage />} />

        <Route path="materials" element={<TeacherMaterialsPage />} />
        <Route path="live-sessions" element={<ComingSoon title="Live Sessions" />} />
        <Route path="assessments" element={<TeacherAssessmentsPage />} />
        <Route path="work" element={<TeacherWorkPage />} />
        <Route path="grading" element={<Navigate to="/teacher/assessments" replace />} />
        <Route path="notifications" element={<TeacherNotificationsPage />} />
      </Route>
    </Route>
  </>
);