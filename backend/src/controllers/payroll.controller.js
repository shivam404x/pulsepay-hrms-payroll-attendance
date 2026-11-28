const { withTransaction } = require('../config/db');
const { AppError, sendSuccess, parsePagination, asyncHandler } = require('../utils/apiResponse');
const { assertEmployeeOwnership } = require('../middleware/auth');

const list = asyncHandler(async (req, res) => {
  const { page, limit, offset } = parsePagination(req.query);
  const { year, month, departmentId, status, employeeId, q = '' } = req.query;

  const scopedEmpId = assertEmployeeOwnership(req, employeeId);
  const conditions = ["p.payroll_status != 'CANCELLED'"];
  const params = [];

  if (scopedEmpId) {
    conditions.push('p.employee_id = ?');
    params.push(scopedEmpId);
  }
  if (year) {
    conditions.push('p.pay_year = ?');
    params.push(Number(year));
  }
  if (month) {
    conditions.push('p.pay_month = ?');
    params.push(Number(month));
  }
  if (departmentId) {
    conditions.push('e.department_id = ?');
    params.push(Number(departmentId));
  }
  if (status) {
    conditions.push('p.payroll_status = ?');
    params.push(status);
  }
  if (q.trim()) {
    const like = `%${q.trim()}%`;
    conditions.push('(e.employee_code LIKE ? OR e.first_name LIKE ? OR e.last_name LIKE ?)');
    params.push(like, like, like);
  }

  const whereClause = `WHERE ${conditions.join(' AND ')}`;

  const [[{ total }]] = await req.db.query(
    `SELECT COUNT(*) AS total
     FROM payroll p
     INNER JOIN employees e ON p.employee_id = e.employee_id
     ${whereClause}`,
    params
  );

  const [rows] = await req.db.query(
    `SELECT p.*, e.employee_code, CONCAT(e.first_name, ' ', e.last_name) AS employee_name,
            d.department_name, des.title AS designation_title
     FROM payroll p
     INNER JOIN employees e ON p.employee_id = e.employee_id
     INNER JOIN departments d ON e.department_id = d.department_id
     INNER JOIN designations des ON e.designation_id = des.designation_id
     ${whereClause}
     ORDER BY p.pay_year DESC, p.pay_month DESC, e.employee_code ASC
     LIMIT ? OFFSET ?`,
    [...params, limit, offset]
  );

  return sendSuccess(res, rows, 'Payroll records fetched', {
    page,
    limit,
    total,
    totalPages: Math.ceil(total / limit),
  });
});

const getPayslip = asyncHandler(async (req, res) => {
  const payrollId = Number(req.params.id);
  const [headerRows] = await req.db.query(
    `SELECT * FROM vw_payroll_payslip_overview WHERE payroll_id = ?`,
    [payrollId]
  );
  if (!headerRows.length) throw new AppError('Payslip not found', 404);

  const header = headerRows[0];
  // Strictly prevents an employee from accessing another employee's payslip via ID tampering
  assertEmployeeOwnership(req, header.employee_id);

  const [details] = await req.db.query(
    `SELECT detail_id, rule_id, component_name, component_type, calculation_basis, amount
     FROM payroll_details
     WHERE payroll_id = ?
     ORDER BY FIELD(component_type, 'EARNING', 'DEDUCTION'), detail_id ASC`,
    [payrollId]
  );

  return sendSuccess(res, {
    ...header,
    earnings: details.filter((d) => d.component_type === 'EARNING'),
    deductions: details.filter((d) => d.component_type === 'DEDUCTION'),
  });
});

const processSingle = asyncHandler(async (req, res) => {
  const { employeeId, year, month } = req.body;
  const conn = await req.db.getConnection();
  try {
    await conn.query('CALL sp_process_employee_payroll(?, ?, ?, ?, @out_pid)', [
      employeeId,
      year,
      month,
      req.user.userId,
    ]);
    const [[{ out_pid }]] = await conn.query('SELECT @out_pid AS out_pid');
    const [rows] = await conn.query('SELECT * FROM vw_payroll_payslip_overview WHERE payroll_id = ?', [out_pid]);
    return sendSuccess(res, rows[0], 'Payroll processed successfully', null, 201);
  } finally {
    conn.release();
  }
});

const processBatch = asyncHandler(async (req, res) => {
  const { departmentId = null, year, month } = req.body;
  const [resultSets] = await req.db.query('CALL sp_process_department_payroll(?, ?, ?, ?)', [
    departmentId ? Number(departmentId) : null,
    year,
    month,
    req.user.userId,
  ]);
  const summary = resultSets[0]?.[0] || { processed_employees: 0, pay_year: year, pay_month: month };
  return sendSuccess(
    res,
    summary,
    `Processed payroll for ${summary.processed_employees} employee(s) for ${year}-${String(month).padStart(2, '0')}`,
    null,
    201
  );
});

const markPaid = asyncHandler(async (req, res) => {
  const payrollId = Number(req.params.id);
  const { paymentReference, paymentMethod } = req.body;

  await req.db.query('CALL sp_mark_payroll_paid(?, ?, ?, ?)', [
    payrollId,
    paymentReference || `TXN-${Date.now()}`,
    paymentMethod || 'BANK_TRANSFER',
    req.user.userId,
  ]);

  const [rows] = await req.db.query('SELECT * FROM vw_payroll_payslip_overview WHERE payroll_id = ?', [payrollId]);
  return sendSuccess(res, rows[0], 'Payroll marked as PAID');
});

const batchPay = asyncHandler(async (req, res) => {
  const { year, month, paymentMethod = 'NEFT' } = req.body;

  const updated = await withTransaction(async (conn) => {
    const [pendingRows] = await conn.query(
      `SELECT payroll_id FROM payroll
       WHERE pay_year = ? AND pay_month = ? AND payroll_status = 'PROCESSED'
       FOR UPDATE`,
      [year, month]
    );

    if (!pendingRows.length) {
      throw new AppError('No PROCESSED payrolls pending payment for this period', 400);
    }

    for (const row of pendingRows) {
      const ref = `${paymentMethod}-${year}${String(month).padStart(2, '0')}-${String(row.payroll_id).padStart(5, '0')}`;
      await conn.query(
        `UPDATE payroll
         SET payroll_status = 'PAID',
             payment_method = ?,
             payment_reference = ?,
             paid_at = CURRENT_TIMESTAMP,
             processed_by_user_id = ?
         WHERE payroll_id = ?`,
        [paymentMethod, ref, req.user.userId, row.payroll_id]
      );
    }

    return pendingRows.length;
  }, req.db);

  return sendSuccess(res, { paidCount: updated, year, month }, `Disbursed ${updated} payroll payments`);
});

module.exports = {
  list,
  getPayslip,
  processSingle,
  processBatch,
  markPaid,
  batchPay,
};
