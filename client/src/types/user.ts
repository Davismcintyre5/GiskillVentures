import type { ID, Role } from './common';

export type AuthUser = {
  id: ID;
  email: string;
  role: Role;
  name?: string;
  avatarUrl?: string;
  mustResetPassword?: boolean;
  trainerRef?: ID | null;
  traineeRef?: ID | null;
};

export type LoginResponse = {
  user: AuthUser;
  accessToken: string;
};