const { pool, withTransaction } = require('../config/db');
const { sendSuccess, asyncHandler } = require('../utils/apiResponse');
const { assertEmployeeOwnership } = require('../middleware/auth');
const { recordAudit } = require('../utils/audit');

const list = asyncHandler(async (req, res) => {
  const { employeeId, includeHistory } = req.query;
  const scopedEmpId = assertEmployeeOwnership(req, employeeId);

  const conditions = [];
  const params = [];

  if (scopedEmpId) {
    conditions.push('ss.employee_id = ?');
    params.push(scopedEmpId);
  }
  if (includeHistory !== 'true') {
    conditions.push('ss.is_active = 1');
  }

  const whereClause = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';

  const [rows] = await req.db.query(
    `SELECT ss.*,
            e.employee_code, CONCAT(e.first_name, ' ', e.last_name) AS employee_name,
            d.department_name, des.title AS designation_title,
            ROUND(
              ss.basic_salary * (1 + ss.hra_percent / 100) +
              ss.transport_allowance + ss.medical_allowance + ss.special_allowance,
              2
            ) AS fixed_gross_monthly
     FROM salary_structures ss
     INNER JOIN employees e ON ss.employee_id = e.employee_id
     INNER JOIN departments d ON e.department_id = d.department_id
     INNER JOIN designations des ON e.designation_id = des.designation_id
     ${whereClause}
     ORDER BY e.employee_code ASC, ss.effective_from DESC`,
    params
  );

  return sendSuccess(res, rows);
});

const upsertStructure = asyncHandler(async (req, res) => {
  const {
    employeeId,
    effectiveFrom,
    basicSalary,
    hraPercent,
    transportAllowance,
    medicalAllowance,
    specialAllowance,
    overtimeHourlyRate,
  } = req.body;

  const created = await withTransaction(async (conn) => {
    await conn.query(
      `UPDATE salary_structures
       SET is_active = 0,
           effective_to = COALESCE(effective_to, DATE_SUB(?, INTERVAL 1 DAY))
       WHERE employee_id = ? AND is_active = 1`,
      [effectiveFrom, employeeId]
    );

    const [result] = await conn.query(
      `INSERT INTO salary_structures (
        employee_id, effective_from, basic_salary, hra_percent,
        transport_allowance, medical_allowance, special_allowance, overtime_hourly_rate,
        is_active, created_by_user_id
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 1, ?)`,
      [
        employeeId,
        effectiveFrom,
        basicSalary,
        hraPercent,
        transportAllowance,
        medicalAllowance,
        specialAllowance,
        overtimeHourlyRate,
        req.user.userId,
      ]
    );

    await recordAudit(conn, {
      userId: req.user.userId,
      action: 'SALARY_STRUCTURE_UPDATED',
      tableName: 'salary_structures',
      recordId: result.insertId,
      newValues: req.body,
      ipAddress: req.ip,
    });

    const [rows] = await conn.query('SELECT * FROM salary_structures WHERE structure_id = ?', [result.insertId]);
    return rows[0];
  }, req.db);

  return sendSuccess(res, created, 'Salary structure saved', null, 201);
});

module.exports = { list, upsertStructure };
