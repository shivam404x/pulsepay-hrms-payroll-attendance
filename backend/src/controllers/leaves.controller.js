const { AppError, sendSuccess, parsePagination, asyncHandler } = require('../utils/apiResponse');
const { assertEmployeeOwnership } = require('../middleware/auth');

const list = asyncHandler(async (req, res) => {
  const { page, limit, offset } = parsePagination(req.query);
  const { employeeId, status, leaveTypeId } = req.query;

  const scopedEmpId = assertEmployeeOwnership(req, employeeId);
  const conditions = [];
  const params = [];

  if (scopedEmpId) {
    conditions.push('l.employee_id = ?');
    params.push(scopedEmpId);
  }
  if (status) {
    conditions.push('l.status = ?');
    params.push(status);
  }
  if (leaveTypeId) {
    conditions.push('l.leave_type_id = ?');
    params.push(Number(leaveTypeId));
  }

  const whereClause = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';

  const [[{ total }]] = await req.db.query(
    `SELECT COUNT(*) AS total FROM leaves l ${whereClause}`,
    params
  );

  const [rows] = await req.db.query(
    `SELECT l.*, e.employee_code, CONCAT(e.first_name, ' ', e.last_name) AS employee_name,
            d.department_name, lt.leave_code, lt.leave_name,
            u.username AS reviewed_by_username
     FROM leaves l
     INNER JOIN employees e ON l.employee_id = e.employee_id
     INNER JOIN departments d ON e.department_id = d.department_id
     INNER JOIN leave_types lt ON l.leave_type_id = lt.leave_type_id
     LEFT JOIN users u ON l.reviewed_by_user_id = u.user_id
     ${whereClause}
     ORDER BY FIELD(l.status, 'PENDING', 'APPROVED', 'REJECTED', 'CANCELLED'), l.applied_at DESC
     LIMIT ? OFFSET ?`,
    [...params, limit, offset]
  );

  return sendSuccess(res, rows, 'Leave requests fetched', {
    page,
    limit,
    total,
    totalPages: Math.ceil(total / limit),
  });
});

const getTypes = asyncHandler(async (req, res) => {
  const [rows] = await req.db.query('SELECT * FROM leave_types ORDER BY leave_type_id ASC');
  return sendSuccess(res, rows);
});

const getBalances = asyncHandler(async (req, res) => {
  const year = Number(req.query.year) || 2026;
  const scopedEmpId = assertEmployeeOwnership(req, req.query.employeeId || req.user.employeeId);

  const params = [year];
  let filter = '';
  if (scopedEmpId) {
    filter = 'AND employee_id = ?';
    params.push(scopedEmpId);
  }

  // Queries Lab 2 View vw_employee_leave_summary
  const [rows] = await req.db.query(
    `SELECT * FROM vw_employee_leave_summary
     WHERE leave_year = ? ${filter}
     ORDER BY employee_code ASC, leave_code ASC`,
    params
  );

  return sendSuccess(res, rows);
});

const apply = asyncHandler(async (req, res) => {
  const empId = assertEmployeeOwnership(req, req.body.employeeId || req.user.employeeId);
  if (!empId) throw new AppError('Employee ID is required', 400);

  const { leaveTypeId, startDate, endDate, reason } = req.body;
  const start = new Date(startDate);
  const end = new Date(endDate);
  if (end < start) throw new AppError('End date cannot be before start date', 400);

  const requestedDays = Math.floor((end - start) / (1000 * 60 * 60 * 24)) + 1;
  const leaveYear = start.getFullYear();

  const [balRows] = await req.db.query(
    `SELECT remaining_days FROM leave_balances
     WHERE employee_id = ? AND leave_type_id = ? AND leave_year = ?`,
    [empId, leaveTypeId, leaveYear]
  );

  if (!balRows.length) {
    throw new AppError(`No leave balance initialized for year ${leaveYear}`, 400);
  }
  if (Number(balRows[0].remaining_days) < requestedDays) {
    throw new AppError(`Insufficient leave balance (${balRows[0].remaining_days} days left, requested ${requestedDays})`, 400);
  }

  // Trigger trg_leave_before_insert computes total_days and is_paid
  const [result] = await req.db.query(
    `INSERT INTO leaves (employee_id, leave_type_id, start_date, end_date, total_days, reason)
     VALUES (?, ?, ?, ?, ?, ?)`,
    [empId, leaveTypeId, startDate, endDate, requestedDays, reason]
  );

  const [rows] = await req.db.query('SELECT * FROM leaves WHERE leave_id = ?', [result.insertId]);
  return sendSuccess(res, rows[0], 'Leave request submitted', null, 201);
});

const review = asyncHandler(async (req, res) => {
  const leaveId = Number(req.params.id);
  const { decision, comment } = req.body;

  // Calls ACID transactional stored procedure (commits or rolls back atomically)
  await req.db.query('CALL sp_approve_or_reject_leave(?, ?, ?, ?)', [
    leaveId,
    req.user.userId,
    decision,
    comment || null,
  ]);

  const [rows] = await req.db.query('SELECT * FROM leaves WHERE leave_id = ?', [leaveId]);
  return sendSuccess(res, rows[0], `Leave request ${decision.toLowerCase()}`);
});

const cancel = asyncHandler(async (req, res) => {
  const leaveId = Number(req.params.id);
  const [rows] = await req.db.query('SELECT * FROM leaves WHERE leave_id = ?', [leaveId]);
  if (!rows.length) throw new AppError('Leave request not found', 404);

  assertEmployeeOwnership(req, rows[0].employee_id);
  if (rows[0].status !== 'PENDING') {
    throw new AppError('Only PENDING leave requests can be cancelled', 400);
  }

  await req.db.query("UPDATE leaves SET status = 'CANCELLED' WHERE leave_id = ?", [leaveId]);
  return sendSuccess(res, { leaveId, status: 'CANCELLED' }, 'Leave request cancelled');
});

module.exports = { list, getTypes, getBalances, apply, review, cancel };
