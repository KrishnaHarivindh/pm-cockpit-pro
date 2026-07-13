export interface RoleUser {
  role: string;
}

export function isAdmin(user: RoleUser | null) {
  return user?.role === 'Admin';
}

export function canViewEmployees(user: RoleUser | null) {
  return user?.role === 'Admin' || user?.role === 'HR';
}

export function canViewReports(user: RoleUser | null) {
  return user?.role === 'Admin' || user?.role === 'Manager' || user?.role === 'HR';
}

export function canManageConfiguration(user: RoleUser | null) {
  return isAdmin(user);
}

export function canManageUsers(user: RoleUser | null) {
  return isAdmin(user);
}
