export const canIssueCertificate = ({
  enrollment,
  attendancePercent,
  assessmentPassed,
  alreadyIssued,
}) => {
  if (!enrollment || enrollment.status !== 'completed') {
    return { ok: false, reason: 'Enrollment not completed' };
  }
  if (alreadyIssued) {
    return { ok: false, reason: 'Certificate already issued' };
  }
  if (attendancePercent != null && attendancePercent < 75) {
    return { ok: false, reason: 'Attendance below threshold' };
  }
  if (assessmentPassed === false) {
    return { ok: false, reason: 'Assessment not passed' };
  }
  return { ok: true };
};