const bcrypt = require('bcryptjs');
const { pool } = require('../config/db');
const { AppError, sendSuccess, parsePagination, asyncHandler } = require('../utils/apiResponse');
const { recordAudit } = require('../utils/audit');

const list = asyncHandler(async (req, res) => {
  const [rows] = await pool.query(
    `SELECT u.user_id, u.employee_id, u.username, u.email, u.is_active, u.last_login_at, u.created_at,
            r.role_id, r.role_name,
            e.employee_code, CONCAT(e.first_name, ' ', e.last_name) AS employee_name,
            d.department_name
     FROM users u
     INNER JOIN roles r ON u.role_id = r.role_id
     LEFT JOIN employees e ON u.employee_id = e.employee_id
     LEFT JOIN departments d ON e.department_id = d.department_id
     ORDER BY u.user_id ASC`
  );
  return sendSuccess(res, rows);
});

const listRoles = asyncHandler(async (req, res) => {
  const [rows] = await pool.query('SELECT * FROM roles ORDER BY role_id ASC');
  return sendSuccess(res, rows);
});

const create = asyncHandler(async (req, res) => {
  const { employeeId, username, email, password, roleId, isActive } = req.body;
  const hash = await bcrypt.hash(password, 10);

  const [result] = await pool.query(
    `INSERT INTO users (employee_id, username, email, password_hash, role_id, is_active)
     VALUES (?, ?, ?, ?, ?, ?)`,
    [employeeId || null, username, email, hash, roleId, isActive ?? 1]
  );

  await recordAudit(pool, {
    userId: req.user.userId,
    action: 'USER_CREATED',
    tableName: 'users',
    recordId: result.insertId,
    newValues: { username, email, roleId, employeeId },
    ipAddress: req.ip,
  });

  const [rows] = await pool.query(
    `SELECT u.user_id, u.employee_id, u.username, u.email, u.is_active, r.role_id, r.role_name
     FROM users u INNER JOIN roles r ON u.role_id = r.role_id WHERE u.user_id = ?`,
    [result.insertId]
  );
  return sendSuccess(res, rows[0], 'User account created', null, 201);
});

const update = asyncHandler(async (req, res) => {
  const id = Number(req.params.id);
  const [existing] = await pool.query('SELECT * FROM users WHERE user_id = ?', [id]);
  if (!existing.length) throw new AppError('User not found', 404);

  const { employeeId, username, email, roleId, isActive, password } = req.body;
  let hash = existing[0].password_hash;
  if (password && password.length >= 6) {
    hash = await bcrypt.hash(password, 10);
  }

  await pool.query(
    `UPDATE users
     SET employee_id = ?,
         username = COALESCE(?, username),
         email = COALESCE(?, email),
         role_id = COALESCE(?, role_id),
         is_active = COALESCE(?, is_active),
         password_hash = ?
     WHERE user_id = ?`,
    [
      employeeId === undefined ? existing[0].employee_id : (employeeId || null),
      username ?? null,
      email ?? null,
      roleId ?? null,
      isActive ?? null,
      hash,
      id,
    ]
  );

  await recordAudit(pool, {
    userId: req.user.userId,
    action: 'USER_UPDATED',
    tableName: 'users',
    recordId: id,
    newValues: { username, email, roleId, isActive },
    ipAddress: req.ip,
  });

  const [rows] = await pool.query(
    `SELECT u.user_id, u.employee_id, u.username, u.email, u.is_active, r.role_id, r.role_name
     FROM users u INNER JOIN roles r ON u.role_id = r.role_id WHERE u.user_id = ?`,
    [id]
  );
  return sendSuccess(res, rows[0], 'User updated');
});

const getAuditLogs = asyncHandler(async (req, res) => {
  const { page, limit, offset } = parsePagination(req.query);
  const [[{ total }]] = await req.db.query('SELECT COUNT(*) AS total FROM audit_logs');

  const [rows] = await req.db.query(
    `SELECT a.*, u.username
     FROM audit_logs a
     LEFT JOIN users u ON a.user_id = u.user_id
     ORDER BY a.audit_id DESC
     LIMIT ? OFFSET ?`,
    [limit, offset]
  );

  return sendSuccess(res, rows, 'Audit logs fetched', {
    page,
    limit,
    total,
    totalPages: Math.ceil(total / limit),
  });
});

module.exports = { list, listRoles, create, update, getAuditLogs };
