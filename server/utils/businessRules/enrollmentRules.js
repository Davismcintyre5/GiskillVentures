export const canEnroll = ({ student, course, existingEnrollment }) => {
  if (!student || !student.isActive) {
    return { ok: false, reason: 'Student is not active' };
  }
  if (!course || !course.isPublished) {
    return { ok: false, reason: 'Course is not published' };
  }
  if (existingEnrollment && existingEnrollment.status === 'active') {
    return { ok: false, reason: 'Student is already enrolled' };
  }
  return { ok: true };
};

export const canWithdraw = ({ enrollment }) => {
  if (!enrollment) return { ok: false, reason: 'Enrollment not found' };
  if (enrollment.status !== 'active') {
    return { ok: false, reason: 'Enrollment is not active' };
  }
  return { ok: true };
};