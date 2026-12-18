import { existsSync } from 'node:fs';
import path from 'node:path';

export const resolveMongoTool = (toolName) => {
  const executableName = `${toolName}${process.platform === 'win32' ? '.exe' : ''}`;
  const configuredPath = process.env[`${toolName.toUpperCase()}_PATH`];
  if (configuredPath) return configuredPath;

  const localToolsPath = process.env.LOCALAPPDATA
    ? path.join(process.env.LOCALAPPDATA, 'MongoDB', 'DatabaseTools', 'bin', executableName)
    : '';
  if (localToolsPath && existsSync(localToolsPath)) return localToolsPath;

  return executableName;
};