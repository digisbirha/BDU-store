import SystemSetting from '../models/SystemSetting.js';
import { SYSTEM_SETTING_DEFAULTS, sanitizeSystemSetting } from '../config/systemSettings.js';

export const getSystemSetting = async (section) => {
  const setting = await SystemSetting.findOne({ key: section }).lean();
  return sanitizeSystemSetting(section, setting?.value || SYSTEM_SETTING_DEFAULTS[section]);
};

export default { getSystemSetting };
