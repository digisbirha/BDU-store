import jwt from 'jsonwebtoken';

const minimumSecretLength = 32;

export const getJwtSecret = () => {
  const secret = process.env.JWT_SECRET?.trim();
  if (!secret || (process.env.NODE_ENV === 'production' && secret.length < minimumSecretLength)) {
    throw new Error(`JWT_SECRET must be configured with at least ${minimumSecretLength} characters.`);
  }
  return secret;
};

export const getAuthTokenExpiry = (user) => process.env.JWT_EXPIRE || (user?.role === 'head' ? '7d' : '1d');
export const getAuthCookieDurationMs = (user) => {
  const configuredDays = Number.parseInt(process.env.JWT_COOKIE_EXPIRE, 10);
  const defaultDays = user?.role === 'head' ? 7 : 1;
  return (Number.isFinite(configuredDays) && configuredDays > 0 ? configuredDays : defaultDays) * 24 * 60 * 60 * 1000;
};

export const signAuthToken = (user) => jwt.sign(
  { id: user._id, role: user.role, sessionVersion: user.sessionVersion || 0 },
  getJwtSecret(),
  { expiresIn: getAuthTokenExpiry(user) },
);

export default { getJwtSecret, signAuthToken };
