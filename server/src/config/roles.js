import { PERMISSIONS, ROLE_PERMISSIONS } from '../../../shared/rolePermissions.js';

export { PERMISSIONS, ROLE_PERMISSIONS };

export const ROLES = Object.freeze({
  ADMIN: 'admin',
  REQUESTER: 'requester',
  HEAD: 'head',
  PROPERTY_ADMIN: 'property_admin',
  STOREKEEPER: 'storekeeper',
  CLERK: 'clerk'
});

export const PERMISSION_LABELS = Object.freeze(Object.fromEntries(
  PERMISSIONS.map((permission) => [permission, permission.split('.').map((part) => part.replace(/_/g, ' ')).join(' / ')]),
));

export const ROLE_DESCRIPTIONS = Object.freeze({
  [ROLES.ADMIN]: 'System Administrator',
  [ROLES.REQUESTER]: 'Material Requester',
  [ROLES.HEAD]: 'Department Head',
  [ROLES.PROPERTY_ADMIN]: 'Property Administrator',
  [ROLES.STOREKEEPER]: 'Store Keeper',
  [ROLES.CLERK]: 'Clerk'
});

export const getEffectivePermissions = (user) => {
  const rolePermissions = ROLE_PERMISSIONS[user?.role] || [];
  if (!Array.isArray(user?.permissions)) return rolePermissions;
  return user.permissions.filter((permission) => rolePermissions.includes(permission));
};

export default ROLES;
