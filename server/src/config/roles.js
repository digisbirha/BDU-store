export const ROLES = Object.freeze({
  ADMIN: 'admin',
  REQUESTER: 'requester',
  HEAD: 'head',
  PROPERTY_ADMIN: 'property_admin',
  STOREKEEPER: 'storekeeper',
  CLERK: 'clerk'
});

export const PERMISSIONS = Object.freeze([
  'request.create',
  'request.approve',
  'request.authorize',
  'inventory.manage',
  'asset.manage',
  'transaction.record',
  'document.manage',
  'user.manage',
  'department.manage',
  'report.view',
  'settings.manage',
  'request.view',
  'request.view_own',
  'request.view_department',
  'request.view_assigned',
  'request.cancel_own',
  'request.reject',
  'request.quantity.update',
  'request.verify',
  'request.assign',
  'inventory.view',
  'inventory.update',
  'inventory.issue',
  'asset.issue',
  'report.view_department',
  'user.view_department',
  'user.view_directory',
  'role.manage',
  'permission.manage',
  'audit.view',
  'backup.manage',
]);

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

export const ROLE_PERMISSIONS = Object.freeze({
  [ROLES.ADMIN]: ['user.manage', 'role.manage', 'department.manage', 'permission.manage', 'request.view', 'inventory.view', 'inventory.manage', 'asset.manage', 'report.view', 'settings.manage', 'audit.view', 'backup.manage'],
  [ROLES.HEAD]: ['request.view_department', 'request.approve', 'request.reject', 'request.quantity.update', 'user.view_department', 'inventory.view', 'report.view_department'],
  [ROLES.PROPERTY_ADMIN]: ['request.view', 'request.authorize', 'request.assign', 'inventory.view', 'inventory.manage', 'asset.manage', 'report.view', 'settings.manage'],
  [ROLES.CLERK]: ['request.view_assigned', 'request.verify', 'request.assign', 'transaction.record', 'document.manage', 'inventory.view', 'user.view_directory'],
  [ROLES.STOREKEEPER]: ['inventory.view', 'inventory.update', 'inventory.issue', 'request.view_assigned', 'asset.issue'],
  [ROLES.REQUESTER]: ['request.create', 'request.view_own', 'request.cancel_own', 'inventory.view'],
});

export const getEffectivePermissions = (user) => {
  const rolePermissions = ROLE_PERMISSIONS[user?.role] || [];
  if (!Array.isArray(user?.permissions)) return rolePermissions;
  return user.permissions.filter((permission) => rolePermissions.includes(permission));
};

export default ROLES;
