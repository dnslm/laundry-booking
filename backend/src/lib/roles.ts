export type UserRole = 'student' | 'admin';

export function normalizeRole(value: string): UserRole {
  return value === 'admin' ? 'admin' : 'student';
}
