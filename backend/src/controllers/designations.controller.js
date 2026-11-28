const { AppError, sendSuccess, asyncHandler } = require('../utils/apiResponse');
const { recordAudit } = require('../utils/audit');

const list = asyncHandler(async (req, res) => {
  const [rows] = await req.db.query(
    `SELECT des.*,
            COUNT(DISTINCT CASE WHEN e.employment_status != 'TERMINATED' THEN e.employee_id END) AS employee_count
     FROM designations des
     LEFT JOIN employees e ON des.designation_id = e.designation_id
     GROUP BY des.designation_id
     ORDER BY des.grade_level DESC, des.title ASC`
  );
  return sendSuccess(res, rows);
});

const create = asyncHandler(async (req, res) => {
  const { designationCode, title, gradeLevel, minSalary, maxSalary } = req.body;
  if (Number(maxSalary) < Number(minSalary)) {
    throw new AppError('Maximum salary must be >= minimum salary', 400);
  }
  const [result] = await req.db.query(
    `INSERT INTO designations (designation_code, title, grade_level, min_salary, max_salary)
     VALUES (?, ?, ?, ?, ?)`,
    [designationCode, title, gradeLevel, minSalary, maxSalary]
  );

  await recordAudit(req.db, {
    userId: req.user.userId,
    action: 'DESIGNATION_CREATED',
    tableName: 'designations',
    recordId: result.insertId,
    newValues: req.body,
    ipAddress: req.ip,
  });

  const [rows] = await req.db.query('SELECT * FROM designations WHERE designation_id = ?', [result.insertId]);
  return sendSuccess(res, rows[0], 'Designation created', null, 201);
});

const update = asyncHandler(async (req, res) => {
  const id = Number(req.params.id);
  const [existing] = await req.db.query('SELECT * FROM designations WHERE designation_id = ?', [id]);
  if (!existing.length) throw new AppError('Designation not found', 404);

  const { designationCode, title, gradeLevel, minSalary, maxSalary } = req.body;
  const nextMin = minSalary ?? existing[0].min_salary;
  const nextMax = maxSalary ?? existing[0].max_salary;
  if (Number(nextMax) < Number(nextMin)) {
    throw new AppError('Maximum salary must be >= minimum salary', 400);
  }

  await req.db.query(
    `UPDATE designations
     SET designation_code = COALESCE(?, designation_code),
         title = COALESCE(?, title),
         grade_level = COALESCE(?, grade_level),
         min_salary = ?,
         max_salary = ?
     WHERE designation_id = ?`,
    [designationCode ?? null, title ?? null, gradeLevel ?? null, nextMin, nextMax, id]
  );

  await recordAudit(req.db, {
    userId: req.user.userId,
    action: 'DESIGNATION_UPDATED',
    tableName: 'designations',
    recordId: id,
    newValues: req.body,
    ipAddress: req.ip,
  });

  const [rows] = await req.db.query('SELECT * FROM designations WHERE designation_id = ?', [id]);
  return sendSuccess(res, rows[0], 'Designation updated');
});

const remove = asyncHandler(async (req, res) => {
  const id = Number(req.params.id);
  const [result] = await req.db.query('DELETE FROM designations WHERE designation_id = ?', [id]);
  if (!result.affectedRows) throw new AppError('Designation not found', 404);
  return sendSuccess(res, null, 'Designation deleted');
});

module.exports = { list, create, update, remove };
