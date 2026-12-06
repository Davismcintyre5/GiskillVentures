import { ROLES, type Role } from '@/utils/constants';
import { useAuth } from './useAuth';

const ADMIN_ROLES: Role[] = [ROLES.SUPER_ADMIN, ROLES.ADMIN];

type Permission =
  | 'school.settings'
  | 'school.manageAdmins'
  | 'school.crud.courses'
  | 'school.crud.staff'
  | 'school.crud.students'
  | 'school.enroll'
  | 'money.record'
  | 'money.viewBalances'
  | 'money.editFees'
  | 'content.lessons'
  | 'content.grade'
  | 'live.schedule'
  | 'live.join'
  | 'certificates.issue'
  | 'maintenance.toggle'
  | 'legal.manage'
  | 'backup.run';

const MATRIX: Record<Permission, Role[]> = {
  'school.settings': [ROLES.SUPER_ADMIN, ROLES.ADMIN],
  'school.manageAdmins': [ROLES.SUPER_ADMIN],
  'school.crud.courses': [ROLES.SUPER_ADMIN, ROLES.ADMIN],
  'school.crud.staff': [ROLES.SUPER_ADMIN, ROLES.ADMIN],
  'school.crud.students': [ROLES.SUPER_ADMIN, ROLES.ADMIN],
  'school.enroll': [ROLES.SUPER_ADMIN, ROLES.ADMIN],
  'money.record': [ROLES.SUPER_ADMIN, ROLES.ADMIN, ROLES.ACCOUNTANT],
  'money.viewBalances': [ROLES.SUPER_ADMIN, ROLES.ADMIN, ROLES.ACCOUNTANT],
  'money.editFees': [ROLES.SUPER_ADMIN, ROLES.ADMIN],
  'content.lessons': [ROLES.SUPER_ADMIN, ROLES.ADMIN, ROLES.TRAINER],
  'content.grade': [ROLES.SUPER_ADMIN, ROLES.ADMIN, ROLES.TRAINER],
  'live.schedule': [ROLES.SUPER_ADMIN, ROLES.ADMIN, ROLES.TRAINER],
  'live.join': [ROLES.SUPER_ADMIN, ROLES.ADMIN, ROLES.TRAINER, ROLES.STUDENT],
  'certificates.issue': [ROLES.SUPER_ADMIN, ROLES.ADMIN],
  'maintenance.toggle': [ROLES.SUPER_ADMIN],
  'legal.manage': [ROLES.SUPER_ADMIN, ROLES.ADMIN],
  'backup.run': [ROLES.SUPER_ADMIN],
};

export const useCan = (permission: Permission): boolean => {
  const { user } = useAuth();
  if (!user) return false;
  return MATRIX[permission].includes(user.role);
};

export const useIsAdmin = (): boolean => {
  const { user } = useAuth();
  return !!user && ADMIN_ROLES.includes(user.role);
};

export default useCan;