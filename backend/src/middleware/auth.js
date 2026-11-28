const jwt = require('jsonwebtoken');
const env = require('../config/env');
const { pool, getPoolForRole } = require('../config/db');
const { AppError } = require('../utils/apiResponse');

async function authenticate(req, res, next) {
  try {
    const authHeader = req.headers.authorization || '';
    if (!authHeader.startsWith('Bearer ')) {
      throw new AppError('Authentication token required', 401);
    }

    const token = authHeader.slice(7).trim();
    const decoded = jwt.verify(token, env.jwt.secret);

    const [rows] = await pool.query(
      `SELECT u.user_id, u.employee_id, u.username, u.email, u.is_active, r.role_name
       FROM users u
       INNER JOIN roles r ON u.role_id = r.role_id
       WHERE u.user_id = ?`,
      [decoded.userId]
    );

    if (!rows.length || !rows[0].is_active) {
      throw new AppError('Account is inactive or no longer exists', 401);
    }

    req.user = {
      userId: rows[0].user_id,
      employeeId: rows[0].employee_id,
      username: rows[0].username,
      email: rows[0].email,
      role: rows[0].role_name,
    };
    req.db = getPoolForRole(rows[0].role_name);
    next();
  } catch (err) {
    if (err.name === 'JsonWebTokenError' || err.name === 'TokenExpiredError') {
      return next(new AppError('Invalid or expired authentication token', 401));
    }
    return next(err);
  }
}

function authorizeRoles(...allowedRoles) {
  return (req, res, next) => {
    if (!req.user) {
      return next(new AppError('Authentication required', 401));
    }
    if (!allowedRoles.includes(req.user.role)) {
      return next(new AppError(`Access forbidden for role ${req.user.role}`, 403));
    }
    return next();
  };
}

/**
 * Enforces strict row-level ownership for EMPLOYEE role.
 * An Employee can NEVER read or mutate another employee's records by passing a different ID.
 */
function assertEmployeeOwnership(req, targetEmployeeId) {
  if (req.user.role === 'EMPLOYEE') {
    if (!req.user.employeeId) {
      throw new AppError('User account is not linked to an employee profile', 403);
    }
    if (targetEmployeeId !== undefined && targetEmployeeId !== null && Number(targetEmployeeId) !== Number(req.user.employeeId)) {
      throw new AppError('Forbidden: You can only access your own employee records', 403);
    }
    return Number(req.user.employeeId);
  }
  return targetEmployeeId !== undefined && targetEmployeeId !== null ? Number(targetEmployeeId) : null;
}

module.exports = {
  authenticate,
  authorizeRoles,
  assertEmployeeOwnership,
};
