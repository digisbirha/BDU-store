export const SYSTEM_SETTING_DEFAULTS = Object.freeze({
  general: {
    systemName: 'BDU Smart Store Management System',
    shortName: 'BDU Smart Store',
    language: 'English',
    dateFormat: 'May 11, 2025 (MM/DD/YYYY)',
    timeFormat: '12 Hour (hh:mm AM/PM)',
    currency: 'ETB - Ethiopian Birr',
    timezone: '(GMT+03:00) Addis Ababa',
    fiscalMonth: 'July',
    footerText: '© 2025 BDU Smart Store Management System. All rights reserved.',
  },
  inventory: {
    reorderLevel: 10,
    minimumStock: 0,
    reorderQuantity: 50,
    negativeStock: false,
    withoutStock: false,
    automaticUpdate: true,
    adjustmentApproval: true,
  },
  notifications: {
    enabled: true,
    inApp: true,
    email: false,
    sms: false,
    unreadCount: 'Yes',
    phone: '',
  },
  security: {
    passwordMinLength: 8,
    sessionDuration: '1 day',
    maxLoginAttempts: 5,
    minLength: 8,
    loginLimit: true,
    attempts: 5,
    timeout: 30,
  },
  store: {
    name: 'BDU Main Store',
    location: 'Bahir Dar University',
    type: 'Main Store',
    status: 'Active',
  },
  workflow: {
    requireAuthorization: true,
    requireApprovalRemarks: false,
    allowPartialIssue: true,
  },
  email: {
    enabled: false,
    host: '',
    port: 587,
    secure: false,
    username: '',
    fromEmail: '',
    fromName: 'BDU Smart Store',
    encryption: 'STARTTLS',
    authentication: 'Login',
    replyTo: '',
    language: 'English',
    html: true,
    logo: true,
    footer: true,
  },
});

export const sanitizeSystemSetting = (section, value = {}) => {
  const defaults = SYSTEM_SETTING_DEFAULTS[section] || {};
  const result = Object.fromEntries(Object.keys(defaults).map((key) => [key, value[key] ?? defaults[key]]));
  if (section === 'inventory') {
    for (const key of ['reorderLevel', 'minimumStock', 'reorderQuantity']) result[key] = Math.max(0, Number(result[key]) || 0);
  }
  if (section === 'security') result.maxLoginAttempts = Math.max(1, Number(result.maxLoginAttempts) || defaults.maxLoginAttempts);
  if (section === 'email') delete result.password;
  return result;
};

export default SYSTEM_SETTING_DEFAULTS;
