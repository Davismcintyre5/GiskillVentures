export type Role = 'super_admin' | 'admin' | 'accountant' | 'trainer' | 'trainee' | 'career_applicant';

export type ApiResponse<T = unknown> = {
  success: true;
  message: string;
  data: T;
  meta?: PaginationMeta;
};

export type ApiError = {
  success: false;
  message: string;
  details?: unknown;
};

export type PaginationMeta = {
  total: number;
  page: number;
  limit: number;
  totalPages: number;
  hasNext: boolean;
  hasPrev: boolean;
};

export type Paginated<T> = {
  items: T[];
  meta: PaginationMeta;
};

export type MaintenanceSurface = 'web' | 'staff' | 'trainee';

export type MaintenanceFlags = {
  web: 'on' | 'off';
  staff: 'on' | 'off';
  trainee: 'on' | 'off';
  message: string;
  updatedAt: string;
  updatedBy: string | null;
};

export type ID = string;