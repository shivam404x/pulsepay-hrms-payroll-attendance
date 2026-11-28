const { withTransaction } = require('../config/db');
const { AppError, sendSuccess, parsePagination, asyncHandler } = require('../utils/apiResponse');
const { assertEmployeeOwnership } = require('../middleware/auth');
const { recordAudit } = require('../utils/audit');

const list = asyncHandler(async (req, res) => {
  const { page, limit, offset } = parsePagination(req.query);
  const { q = '', departmentId, status, employmentType } = req.query;

  const conditions = [];
  const params = [];

  if (req.user.role === 'EMPLOYEE') {
    conditions.push('e.employee_id = ?');
    params.push(req.user.employeeId);
  }
  if (q.trim()) {
    const like = `%${q.trim()}%`;
    conditions.push('(e.employee_code LIKE ? OR e.first_name LIKE ? OR e.last_name LIKE ? OR e.email LIKE ?)');
    params.push(like, like, like, like);
  }
  if (departmentId) {
    conditions.push('e.department_id = ?');
    params.push(Number(departmentId));
  }
  if (status) {
    conditions.push('e.employment_status = ?');
    params.push(status);
  }
  if (employmentType) {
    conditions.push('e.employment_type = ?');
    params.push(employmentType);
  }

  const whereClause = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';

  const [[{ total }]] = await req.db.query(
    `SELECT COUNT(*) AS total FROM employees e ${whereClause}`,
    params
  );

  const [rows] = await req.db.query(
    `SELECT e.*, d.department_code, d.department_name,
            des.title AS designation_title, des.grade_level,
            CONCAT(m.first_name, ' ', m.last_name) AS manager_name,
            ss.basic_salary
     FROM employees e
     INNER JOIN departments d ON e.department_id = d.department_id
     INNER JOIN designations des ON e.designation_id = des.designation_id
     LEFT JOIN employees m ON e.manager_id = m.employee_id
     LEFT JOIN salary_structures ss ON ss.employee_id = e.employee_id AND ss.is_active = 1
     ${whereClause}
     ORDER BY e.employee_id ASC
     LIMIT ? OFFSET ?`,
    [...params, limit, offset]
  );

  return sendSuccess(res, rows, 'Employees fetched', {
    page,
    limit,
    total,
    totalPages: Math.ceil(total / limit),
  });
});

const getById = asyncHandler(async (req, res) => {
  const targetId = assertEmployeeOwnership(req, req.params.id);

  const [rows] = await req.db.query(
    `SELECT e.*, d.department_name, des.title AS designation_title, des.grade_level,
            CONCAT(m.first_name, ' ', m.last_name) AS manager_name
     FROM employees e
     INNER JOIN departments d ON e.department_id = d.department_id
     INNER JOIN designations des ON e.designation_id = des.designation_id
     LEFT JOIN employees m ON e.manager_id = m.employee_id
     WHERE e.employee_id = ?`,
    [targetId]
  );

  if (!rows.length) throw new AppError('Employee not found', 404);

  const [salaryRows] = await req.db.query(
    `SELECT * FROM salary_structures WHERE employee_id = ? AND is_active = 1 ORDER BY effective_from DESC LIMIT 1`,
    [targetId]
  );

  const [leaveBalances] = await req.db.query(
    `SELECT lt.leave_code, lt.leave_name, lt.is_paid, lb.leave_year, lb.allocated_days, lb.used_days, lb.remaining_days
     FROM leave_balances lb
     INNER JOIN leave_types lt ON lb.leave_type_id = lt.leave_type_id
     WHERE lb.employee_id = ? AND lb.leave_year = YEAR(CURDATE())`,
    [targetId]
  );

  return sendSuccess(res, {
    ...rows[0],
    activeSalaryStructure: salaryRows[0] || null,
    leaveBalances,
  });
});

const create = asyncHandler(async (req, res) => {
  const payload = req.body;

  const created = await withTransaction(async (conn) => {
    const [result] = await conn.query(
      `INSERT INTO employees (
        employee_code, first_name, last_name, email, phone, hire_date,
        employment_status, employment_type, department_id, designation_id, manager_id,
        bank_account_no, bank_name, ifsc_or_routing, tax_identifier
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        payload.employeeCode,
        payload.firstName,
        payload.lastName,
        payload.email,
        payload.phone,
        payload.hireDate,
        payload.employmentStatus || 'ACTIVE',
        payload.employmentType || 'FULL_TIME',
        payload.departmentId,
        payload.designationId,
        payload.managerId || null,
        payload.bankAccountNo,
        payload.bankName,
        payload.ifscOrRouting,
        payload.taxIdentifier,
      ]
    );

    const newEmployeeId = result.insertId;
    const leaveYear = new Date(payload.hireDate).getFullYear() || 2026;

    // Seed leave balances for the new employee
    await conn.query(
      `INSERT INTO leave_balances (employee_id, leave_type_id, leave_year, allocated_days, used_days)
       SELECT ?, leave_type_id, ?, annual_quota, 0 FROM leave_types`,
      [newEmployeeId, leaveYear]
    );

    if (payload.basicSalary && Number(payload.basicSalary) > 0) {
      await conn.query(
        `INSERT INTO salary_structures (
          employee_id, effective_from, basic_salary, hra_percent,
          transport_allowance, medical_allowance, special_allowance, overtime_hourly_rate,
          is_active, created_by_user_id
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 1, ?)`,
        [
          newEmployeeId,
          payload.hireDate,
          payload.basicSalary,
          payload.hraPercent ?? 40,
          payload.transportAllowance ?? 2500,
          payload.medicalAllowance ?? 2000,
          payload.specialAllowance ?? 5000,
          payload.overtimeHourlyRate ?? 400,
          req.user.userId,
        ]
      );
    }

    await recordAudit(conn, {
      userId: req.user.userId,
      action: 'EMPLOYEE_CREATED',
      tableName: 'employees',
      recordId: newEmployeeId,
      newValues: { employeeCode: payload.employeeCode, email: payload.email },
      ipAddress: req.ip,
    });

    const [rows] = await conn.query('SELECT * FROM employees WHERE employee_id = ?', [newEmployeeId]);
    return rows[0];
  }, req.db);

  return sendSuccess(res, created, 'Employee created successfully', null, 201);
});

const update = asyncHandler(async (req, res) => {
  const employeeId = Number(req.params.id);
  const payload = req.body;

  const [existingRows] = await req.db.query('SELECT * FROM employees WHERE employee_id = ?', [employeeId]);
  if (!existingRows.length) throw new AppError('Employee not found', 404);

  const fields = {
    employee_code: payload.employeeCode,
    first_name: payload.firstName,
    last_name: payload.lastName,
    email: payload.email,
    phone: payload.phone,
    hire_date: payload.hireDate,
    employment_status: payload.employmentStatus,
    employment_type: payload.employmentType,
    department_id: payload.departmentId,
    designation_id: payload.designationId,
    manager_id: payload.managerId === '' ? null : payload.managerId,
    bank_account_no: payload.bankAccountNo,
    bank_name: payload.bankName,
    ifsc_or_routing: payload.ifscOrRouting,
    tax_identifier: payload.taxIdentifier,
  };

  const setClauses = [];
  const params = [];
  for (const [col, val] of Object.entries(fields)) {
    if (val !== undefined) {
      setClauses.push(`${col} = ?`);
      params.push(val);
    }
  }

  if (!setClauses.length) throw new AppError('No fields provided for update', 400);

  await req.db.query(`UPDATE employees SET ${setClauses.join(', ')} WHERE employee_id = ?`, [...params, employeeId]);
  await recordAudit(req.db, {
    userId: req.user.userId,
    action: 'EMPLOYEE_UPDATED',
    tableName: 'employees',
    recordId: employeeId,
    oldValues: { status: existingRows[0].employment_status, department_id: existingRows[0].department_id },
    newValues: payload,
    ipAddress: req.ip,
  });

  const [updated] = await req.db.query('SELECT * FROM employees WHERE employee_id = ?', [employeeId]);
  return sendSuccess(res, updated[0], 'Employee updated successfully');
});

const remove = asyncHandler(async (req, res) => {
  const employeeId = Number(req.params.id);
  const [existing] = await req.db.query('SELECT * FROM employees WHERE employee_id = ?', [employeeId]);
  if (!existing.length) throw new AppError('Employee not found', 404);

  // Check if payroll history exists -> soft terminate to preserve audit integrity
  const [[{ payrollCount }]] = await req.db.query(
    'SELECT COUNT(*) AS payrollCount FROM payroll WHERE employee_id = ?',
    [employeeId]
  );

  if (payrollCount > 0) {
    await req.db.query(
      "UPDATE employees SET employment_status = 'TERMINATED' WHERE employee_id = ?",
      [employeeId]
    );
    await recordAudit(req.db, {
      userId: req.user.userId,
      action: 'EMPLOYEE_TERMINATED',
      tableName: 'employees',
      recordId: employeeId,
      ipAddress: req.ip,
    });
    return sendSuccess(res, { employeeId, status: 'TERMINATED' }, 'Employee marked TERMINATED to preserve payroll history');
  }

  await req.db.query('DELETE FROM employees WHERE employee_id = ?', [employeeId]);
  await recordAudit(req.db, {
    userId: req.user.userId,
    action: 'EMPLOYEE_DELETED',
    tableName: 'employees',
    recordId: employeeId,
    ipAddress: req.ip,
  });

  return sendSuccess(res, null, 'Employee deleted successfully');
});

module.exports = { list, getById, create, update, remove };
