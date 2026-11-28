const { AppError, sendSuccess, asyncHandler } = require('../utils/apiResponse');
const { recordAudit } = require('../utils/audit');

const list = asyncHandler(async (req, res) => {
  const [rows] = await req.db.query(
    `SELECT d.*,
            CONCAT(m.first_name, ' ', m.last_name) AS manager_name,
            COUNT(DISTINCT CASE WHEN e.employment_status != 'TERMINATED' THEN e.employee_id END) AS employee_count,
            ROUND(COALESCE(SUM(CASE WHEN e.employment_status != 'TERMINATED' THEN ss.basic_salary ELSE 0 END), 0), 2) AS monthly_basic_commitment
     FROM departments d
     LEFT JOIN employees m ON d.manager_employee_id = m.employee_id
     LEFT JOIN employees e ON d.department_id = e.department_id
     LEFT JOIN salary_structures ss ON e.employee_id = ss.employee_id AND ss.is_active = 1
     GROUP BY d.department_id, m.first_name, m.last_name
     ORDER BY d.department_name ASC`
  );
  return sendSuccess(res, rows);
});

const create = asyncHandler(async (req, res) => {
  const { departmentCode, departmentName, location, budget, managerEmployeeId } = req.body;
  const [result] = await req.db.query(
    `INSERT INTO departments (department_code, department_name, location, budget, manager_employee_id)
     VALUES (?, ?, ?, ?, ?)`,
    [departmentCode, departmentName, location || 'Bengaluru HQ', budget ?? 0, managerEmployeeId || null]
  );

  await recordAudit(req.db, {
    userId: req.user.userId,
    action: 'DEPARTMENT_CREATED',
    tableName: 'departments',
    recordId: result.insertId,
    newValues: req.body,
    ipAddress: req.ip,
  });

  const [rows] = await req.db.query('SELECT * FROM departments WHERE department_id = ?', [result.insertId]);
  return sendSuccess(res, rows[0], 'Department created', null, 201);
});

const update = asyncHandler(async (req, res) => {
  const id = Number(req.params.id);
  const [existing] = await req.db.query('SELECT * FROM departments WHERE department_id = ?', [id]);
  if (!existing.length) throw new AppError('Department not found', 404);

  const { departmentCode, departmentName, location, budget, managerEmployeeId } = req.body;
  await req.db.query(
    `UPDATE departments
     SET department_code = COALESCE(?, department_code),
         department_name = COALESCE(?, department_name),
         location = COALESCE(?, location),
         budget = COALESCE(?, budget),
         manager_employee_id = ?
     WHERE department_id = ?`,
    [
      departmentCode ?? null,
      departmentName ?? null,
      location ?? null,
      budget ?? null,
      managerEmployeeId === undefined ? existing[0].manager_employee_id : (managerEmployeeId || null),
      id,
    ]
  );

  await recordAudit(req.db, {
    userId: req.user.userId,
    action: 'DEPARTMENT_UPDATED',
    tableName: 'departments',
    recordId: id,
    newValues: req.body,
    ipAddress: req.ip,
  });

  const [rows] = await req.db.query('SELECT * FROM departments WHERE department_id = ?', [id]);
  return sendSuccess(res, rows[0], 'Department updated');
});

const remove = asyncHandler(async (req, res) => {
  const id = Number(req.params.id);
  const [result] = await req.db.query('DELETE FROM departments WHERE department_id = ?', [id]);
  if (!result.affectedRows) throw new AppError('Department not found', 404);
  await recordAudit(req.db, {
    userId: req.user.userId,
    action: 'DEPARTMENT_DELETED',
    tableName: 'departments',
    recordId: id,
    ipAddress: req.ip,
  });
  return sendSuccess(res, null, 'Department deleted');
});

module.exports = { list, create, update, remove };
