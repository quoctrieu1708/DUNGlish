export const ROLES = {
  ADMIN: 'ADMIN',
  TEACHER: 'TEACHER',
  STUDENT: 'STUDENT',
} as const;

export const ROLE_COLORS = {
  [ROLES.ADMIN]: 'bg-indigo-100 text-indigo-700',
  [ROLES.TEACHER]: 'bg-teal-100 text-teal-700',
  [ROLES.STUDENT]: 'bg-sky-100 text-sky-700',
};

export const ROLE_LABELS = {
  [ROLES.ADMIN]: 'Quản trị viên',
  [ROLES.TEACHER]: 'Giáo viên',
  [ROLES.STUDENT]: 'Học viên',
};

export const STATUS_COLORS = {
  active: 'bg-emerald-100 text-emerald-700',
  inactive: 'bg-red-100 text-red-700',
};
