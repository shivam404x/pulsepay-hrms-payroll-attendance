const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { pool } = require('../config/db');
const env = require('../config/env');
const { AppError, sendSuccess, asyncHandler } = require('../utils/apiResponse');
const { recordAudit } = require('../utils/audit');

const login = asyncHandler(async (req, res) => {
  const { identifier, password } = req.body;

  const [rows] = await pool.query(
    `SELECT u.user_id, u.employee_id, u.username, u.email, u.password_hash, u.is_active,
            r.role_name,
            e.employee_code, e.first_name, e.last_name, e.department_id, e.designation_id,
            d.department_name, des.title AS designation_title
     FROM users u
     INNER JOIN roles r ON u.role_id = r.role_id
     LEFT JOIN employees e ON u.employee_id = e.employee_id
     LEFT JOIN departments d ON e.department_id = d.department_id
     LEFT JOIN designations des ON e.designation_id = des.designation_id
     WHERE u.username = ? OR u.email = ?
     LIMIT 1`,
    [identifier, identifier]
  );

  if (!rows.length) {
    throw new AppError('Invalid username/email or password', 401);
  }

  const user = rows[0];
  if (!user.is_active) {
    throw new AppError('Your account has been deactivated. Contact Admin.', 403);
  }

  const isValid = await bcrypt.compare(password, user.password_hash);
  if (!isValid) {
    throw new AppError('Invalid username/email or password', 401);
  }

  await pool.query('UPDATE users SET last_login_at = CURRENT_TIMESTAMP WHERE user_id = ?', [user.user_id]);
  await recordAudit(pool, {
    userId: user.user_id,
    action: 'USER_LOGIN',
    tableName: 'users',
    recordId: user.user_id,
    ipAddress: req.ip,
  });

  const token = jwt.sign(
    { userId: user.user_id, role: user.role_name, employeeId: user.employee_id },
    env.jwt.secret,
    { expiresIn: env.jwt.expiresIn }
  );

  return sendSuccess(res, {
    token,
    user: {
      userId: user.user_id,
      employeeId: user.employee_id,
      employeeCode: user.employee_code,
      username: user.username,
      email: user.email,
      fullName: user.first_name ? `${user.first_name} ${user.last_name}` : user.username,
      role: user.role_name,
      departmentId: user.department_id,
      departmentName: user.department_name,
      designationTitle: user.designation_title,
    },
  }, 'Login successful');
});

const getMe = asyncHandler(async (req, res) => {
  const [rows] = await pool.query(
    `SELECT u.user_id, u.employee_id, u.username, u.email, u.last_login_at,
            r.role_name,
            e.employee_code, e.first_name, e.last_name, e.phone, e.hire_date,
            e.employment_status, e.employment_type, e.bank_name, e.bank_account_no, e.tax_identifier,
            d.department_id, d.department_name,
            des.designation_id, des.title AS designation_title, des.grade_level
     FROM users u
     INNER JOIN roles r ON u.role_id = r.role_id
     LEFT JOIN employees e ON u.employee_id = e.employee_id
     LEFT JOIN departments d ON e.department_id = d.department_id
     LEFT JOIN designations des ON e.designation_id = des.designation_id
     WHERE u.user_id = ?`,
    [req.user.userId]
  );

  if (!rows.length) {
    throw new AppError('User profile not found', 404);
  }
  const u = rows[0];
  return sendSuccess(res, {
    userId: u.user_id,
    employeeId: u.employee_id,
    employeeCode: u.employee_code,
    username: u.username,
    email: u.email,
    fullName: u.first_name ? `${u.first_name} ${u.last_name}` : u.username,
    phone: u.phone,
    hireDate: u.hire_date,
    employmentStatus: u.employment_status,
    employmentType: u.employment_type,
    bankName: u.bank_name,
    bankAccountNo: u.bank_account_no,
    taxIdentifier: u.tax_identifier,
    role: u.role_name,
    departmentId: u.department_id,
    departmentName: u.department_name,
    designationTitle: u.designation_title,
    gradeLevel: u.grade_level,
    lastLoginAt: u.last_login_at,
  });
});

const changePassword = asyncHandler(async (req, res) => {
  const { currentPassword, newPassword } = req.body;
  const [rows] = await pool.query('SELECT password_hash FROM users WHERE user_id = ?', [req.user.userId]);
  if (!rows.length) throw new AppError('User not found', 404);

  const ok = await bcrypt.compare(currentPassword, rows[0].password_hash);
  if (!ok) throw new AppError('Current password is incorrect', 400);

  const hash = await bcrypt.hash(newPassword, 10);
  await pool.query('UPDATE users SET password_hash = ? WHERE user_id = ?', [hash, req.user.userId]);
  await recordAudit(pool, {
    userId: req.user.userId,
    action: 'PASSWORD_CHANGED',
    tableName: 'users',
    recordId: req.user.userId,
    ipAddress: req.ip,
  });

  return sendSuccess(res, null, 'Password updated successfully');
});

module.exports = { login, getMe, changePassword };
