const { pool, withTransaction } = require('../config/db');
const { AppError, sendSuccess, parsePagination, asyncHandler } = require('../utils/apiResponse');
const { assertEmployeeOwnership } = require('../middleware/auth');

const list = asyncHandler(async (req, res) => {
  const { page, limit, offset } = parsePagination(req.query);
  const { employeeId, departmentId, date, year, month, status, q = '' } = req.query;

  const scopedEmpId = assertEmployeeOwnership(req, employeeId);
  const conditions = [];
  const params = [];

  if (scopedEmpId) {
    conditions.push('a.employee_id = ?');
    params.push(scopedEmpId);
  }
  if (departmentId) {
    conditions.push('e.department_id = ?');
    params.push(Number(departmentId));
  }
  if (date) {
    conditions.push('a.attendance_date = ?');
    params.push(date);
  }
  if (year) {
    conditions.push('YEAR(a.attendance_date) = ?');
    params.push(Number(year));
  }
  if (month) {
    conditions.push('MONTH(a.attendance_date) = ?');
    params.push(Number(month));
  }
  if (status) {
    conditions.push('a.status = ?');
    params.push(status);
  }
  if (q.trim()) {
    const like = `%${q.trim()}%`;
    conditions.push('(e.employee_code LIKE ? OR e.first_name LIKE ? OR e.last_name LIKE ?)');
    params.push(like, like, like);
  }

  const whereClause = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';

  const [[{ total }]] = await req.db.query(
    `SELECT COUNT(*) AS total
     FROM attendance a
     INNER JOIN employees e ON a.employee_id = e.employee_id
     ${whereClause}`,
    params
  );

  const [rows] = await req.db.query(
    `SELECT a.*, e.employee_code, CONCAT(e.first_name, ' ', e.last_name) AS employee_name,
            d.department_name
     FROM attendance a
     INNER JOIN employees e ON a.employee_id = e.employee_id
     INNER JOIN departments d ON e.department_id = d.department_id
     ${whereClause}
     ORDER BY a.attendance_date DESC, e.employee_code ASC
     LIMIT ? OFFSET ?`,
    [...params, limit, offset]
  );

  return sendSuccess(res, rows, 'Attendance records fetched', {
    page,
    limit,
    total,
    totalPages: Math.ceil(total / limit),
  });
});

const checkIn = asyncHandler(async (req, res) => {
  const empId = assertEmployeeOwnership(req, req.body.employeeId || req.user.employeeId);
  if (!empId) throw new AppError('Employee ID is required', 400);

  const today = req.body.attendanceDate || new Date().toISOString().slice(0, 10);
  const nowTime = req.body.checkInTime || new Date().toTimeString().slice(0, 8);
  const status = req.body.status || (nowTime > '09:30:00' ? 'LATE' : 'PRESENT');

  await req.db.query(
    `INSERT INTO attendance (employee_id, attendance_date, check_in_time, status, remarks, marked_by_user_id)
     VALUES (?, ?, ?, ?, ?, ?)
     ON DUPLICATE KEY UPDATE
       check_in_time = COALESCE(check_in_time, VALUES(check_in_time)),
       status = VALUES(status),
       remarks = COALESCE(VALUES(remarks), remarks),
       marked_by_user_id = VALUES(marked_by_user_id)`,
    [empId, today, nowTime, status, req.body.remarks || 'Self check-in', req.user.userId]
  );

  const [rows] = await req.db.query(
    'SELECT * FROM attendance WHERE employee_id = ? AND attendance_date = ?',
    [empId, today]
  );
  return sendSuccess(res, rows[0], 'Checked in successfully');
});

const checkOut = asyncHandler(async (req, res) => {
  const empId = assertEmployeeOwnership(req, req.body.employeeId || req.user.employeeId);
  if (!empId) throw new AppError('Employee ID is required', 400);

  const today = req.body.attendanceDate || new Date().toISOString().slice(0, 10);
  const nowTime = req.body.checkOutTime || new Date().toTimeString().slice(0, 8);

  const [existing] = await req.db.query(
    'SELECT * FROM attendance WHERE employee_id = ? AND attendance_date = ?',
    [empId, today]
  );
  if (!existing.length || !existing[0].check_in_time) {
    throw new AppError('Cannot check out before checking in for this date', 400);
  }

  // Trigger trg_attendance_before_update automatically computes work_hours & overtime_hours
  await req.db.query(
    `UPDATE attendance
     SET check_out_time = ?, marked_by_user_id = ?
     WHERE employee_id = ? AND attendance_date = ?`,
    [nowTime, req.user.userId, empId, today]
  );

  const [rows] = await req.db.query(
    'SELECT * FROM attendance WHERE employee_id = ? AND attendance_date = ?',
    [empId, today]
  );
  return sendSuccess(res, rows[0], 'Checked out successfully');
});

const markAttendance = asyncHandler(async (req, res) => {
  const { employeeId, attendanceDate, checkInTime, checkOutTime, status, remarks } = req.body;

  await req.db.query(
    `INSERT INTO attendance (
      employee_id, attendance_date, check_in_time, check_out_time, status, remarks, marked_by_user_id
    ) VALUES (?, ?, ?, ?, ?, ?, ?)
    ON DUPLICATE KEY UPDATE
      check_in_time = VALUES(check_in_time),
      check_out_time = VALUES(check_out_time),
      status = VALUES(status),
      remarks = VALUES(remarks),
      marked_by_user_id = VALUES(marked_by_user_id)`,
    [employeeId, attendanceDate, checkInTime || null, checkOutTime || null, status, remarks || null, req.user.userId]
  );

  const [rows] = await req.db.query(
    'SELECT * FROM attendance WHERE employee_id = ? AND attendance_date = ?',
    [employeeId, attendanceDate]
  );
  return sendSuccess(res, rows[0], 'Attendance saved', null, 201);
});

const bulkMarkAttendance = asyncHandler(async (req, res) => {
  const { attendanceDate, records } = req.body;
  await withTransaction(async (conn) => {
    for (const r of records) {
      await conn.query(
        `INSERT INTO attendance (
          employee_id, attendance_date, check_in_time, check_out_time, status, remarks, marked_by_user_id
        ) VALUES (?, ?, ?, ?, ?, ?, ?)
        ON DUPLICATE KEY UPDATE
          check_in_time = VALUES(check_in_time),
          check_out_time = VALUES(check_out_time),
          status = VALUES(status),
          remarks = VALUES(remarks),
          marked_by_user_id = VALUES(marked_by_user_id)`,
        [
          r.employeeId,
          attendanceDate,
          r.checkInTime || '09:00:00',
          r.checkOutTime || '18:00:00',
          r.status || 'PRESENT',
          r.remarks || 'Bulk marked by HR',
          req.user.userId,
        ]
      );
    }
  }, req.db);
  return sendSuccess(res, { count: records.length, attendanceDate }, 'Bulk attendance updated');
});

const summary = asyncHandler(async (req, res) => {
  const year = Number(req.query.year) || 2026;
  const month = Number(req.query.month) || 11;
  const scopedEmpId = assertEmployeeOwnership(req, req.query.employeeId);

  const params = [year, month];
  let empFilter = '';
  if (scopedEmpId) {
    empFilter = 'AND employee_id = ?';
    params.push(scopedEmpId);
  }

  const [rows] = await req.db.query(
    `SELECT * FROM vw_monthly_attendance_summary
     WHERE att_year = ? AND att_month = ? ${empFilter}
     ORDER BY employee_code ASC`,
    params
  );
  return sendSuccess(res, rows);
});

module.exports = {
  list,
  checkIn,
  checkOut,
  markAttendance,
  bulkMarkAttendance,
  summary,
};
