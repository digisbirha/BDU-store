import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import { getEffectivePermissions, ROLES } from '../config/roles.js';
import { USER_STATUSES } from '../constants/statuses.js';
import { getJwtSecret } from '../config/auth.js';

const getCookieToken = (cookieHeader) => {
  const tokenCookie = cookieHeader?.split(';').find((cookie) => cookie.trim().startsWith('token='));
  return tokenCookie ? decodeURIComponent(tokenCookie.trim().slice('token='.length)) : null;
};

/**
 * @desc    Verify Bearer JWT token & attach authenticated user to request
 */
export const protect = async (req, res, next) => {
  let token;

  // Extract Bearer token from Headers or Cookies
  if (
    /^Bearer\s+\S+$/i.test(req.headers.authorization || '')
  ) {
    token = req.headers.authorization.split(' ')[1];
  } else {
    token = req.cookies?.token || getCookieToken(req.headers.cookie);
  }

  if (!token) {
    return res.status(401).json({
      success: false,
      message: 'Access denied. No authentication token provided.',
    });
  }

  try {
    // Verify JWT Signature
    const decoded = jwt.verify(token, getJwtSecret());

    // Fetch user excluding password
    const user = await User.findById(decoded.id).select('-password');

    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'The user belonging to this token no longer exists.',
      });
    }

    // Verify account active status
    if (!user.isActive || (user.status && user.status !== USER_STATUSES.ACTIVE)) {
      return res.status(403).json({
        success: false,
        message: 'Your account has been deactivated. Contact the Administrator.',
      });
    }

    if ((decoded.sessionVersion ?? 0) !== (user.sessionVersion || 0)) {
      return res.status(401).json({ success: false, message: 'Your session has expired. Please sign in again.' });
    }

    // Attach user object to Express request context
    req.user = user;
    next();
  } catch (error) {
    return res.status(401).json({
      success: false,
      message: 'Invalid or expired authentication token.',
    });
  }
};

/**
 * @desc    Role-Based Access Control (RBAC) Guard Middleware
 * @param   {...String} allowedRoles - System roles permitted to execute route
 */
export const authorize = (...allowedRoles) => {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        message: 'User authentication context missing.',
      });
    }

    // Check permissions
    if (!allowedRoles.includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: `Forbidden: Role '${req.user.role}' is not authorized to access this resource.`,
      });
    }

    next();
  };
};

export const requireAuth = protect;
export const requireRole = (...allowedRoles) => authorize(...allowedRoles);
export const requirePermission = (permission) => (req, res, next) => {
  if (!req.user) return res.status(401).json({ success: false, message: 'Not authenticated.' });
  if (getEffectivePermissions(req.user).includes(permission)) return next();
  return res.status(403).json({ success: false, message: `Permission '${permission}' is required.` });
};

export const requireAnyPermission = (...permissions) => (req, res, next) => {
  if (!req.user) return res.status(401).json({ success: false, message: 'Not authenticated.' });
  if (permissions.some((permission) => getEffectivePermissions(req.user).includes(permission))) return next();
  return res.status(403).json({ success: false, message: `One of these permissions is required: ${permissions.join(', ')}.` });
};

/**
 * @desc    Department Scope Guard Middleware (For Department Heads)
 * Ensures Department Heads only approve/reject requests originating within their department.
 */
export const restrictToDepartment = (req, res, next) => {
  if (req.user.role !== ROLES.HEAD) return next();
  const authorizedDepartment = req.user.department?.trim();
  if (!authorizedDepartment) {
    return res.status(403).json({ success: false, message: 'Head account has no authorized department.' });
  }

  const scopedValues = [
    req.body?.department,
    req.query?.department,
    req.params?.department,
  ].filter((value) => typeof value === 'string' && value.trim().length > 0);

  const requestedDepartment = scopedValues[0]?.trim();
  if (requestedDepartment && requestedDepartment !== authorizedDepartment) {
    return res.status(403).json({
      success: false,
      message: `Access denied. You can only manage requests for ${authorizedDepartment}.`,
    });
  }

  next();
};

export const requireDepartmentAccess = (departmentSource = 'query') => (req, res, next) => {
  if (!req.user || req.user.role !== ROLES.HEAD) return next();
  const authorizedDepartment = req.user.department?.trim();
  if (!authorizedDepartment) {
    return res.status(403).json({ success: false, message: 'Head account has no authorized department.' });
  }

  const candidate = departmentSource === 'body'
    ? req.body?.department
    : departmentSource === 'params'
      ? req.params?.department
      : req.query?.department;

  if (candidate && String(candidate).trim() !== authorizedDepartment) {
    return res.status(403).json({
      success: false,
      message: `Access denied. You can only access ${authorizedDepartment} department information.`,
    });
  }

  req.departmentScope = authorizedDepartment;
  next();
};

export default protect;