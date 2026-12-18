import { ROLES } from '../config/roles.js';

export const assertBackupAdministrator = (user) => {
  if (user?.role !== ROLES.ADMIN) {
    throw Object.assign(new Error('Only administrators can manage backups.'), { statusCode: 403 });
  }
};