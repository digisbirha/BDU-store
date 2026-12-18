const roleAliases = Object.freeze({
  admin: 'admin',
  administrator: 'admin',
  'system admin': 'admin',
  'system administrator': 'admin',
  requester: 'requester',
  user: 'requester',
  employee: 'requester',
  staff: 'requester',
  'employee requester': 'requester',
  'material requester': 'requester',
  head: 'head',
  'department head': 'head',
  'head approver': 'head',
  clerk: 'clerk',
  storekeeper: 'storekeeper',
  'store keeper': 'storekeeper',
  'inventory keeper': 'storekeeper',
  'property admin': 'property_admin',
  'property administrator': 'property_admin',
});

export const normalizeUserRole = (value) => {
  const normalized = String(value ?? '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
  return Object.prototype.hasOwnProperty.call(roleAliases, normalized) ? roleAliases[normalized] : '';
};
