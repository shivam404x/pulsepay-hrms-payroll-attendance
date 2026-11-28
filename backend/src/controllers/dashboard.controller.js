const { pool } = require('../config/db');
const { sendSuccess, asyncHandler } = require('../utils/apiResponse');

const getOverview = asyncHandler(async (req, res) => {
  // Latest processed payroll period
  const [latestPeriodRows] = await req.db.query(
    `SELECT pay_year, pay_month
     FROM payroll
     WHERE payroll_status != 'CANCELLED'
     ORDER BY pay_year DESC, pay_month DESC
     LIMIT 1`
  );
  const latestYear = latestPeriodRows[0]?.pay_year || 2026;
  const latestMonth = latestPeriodRows[0]?.pay_month || 10;

  // Latest attendance month
  const [latestAttRows] = await req.db.query(
    `SELECT YEAR(MAX(attendance_date)) AS att_year, MONTH(MAX(attendance_date)) AS att_month, MAX(attendance_date) AS latest_date
     FROM attendance`
  );
  const attYear = latestAttRows[0]?.att_year || 2026;
  const attMonth = latestAttRows[0]?.att_month || 11;
  const latestAttDate = latestAttRows[0]?.latest_date;

  if (req.user.role === 'EMPLOYEE' && req.user.employeeId) {
    const empId = req.user.employeeId;

    const [[empStats]] = await req.db.query(
      `SELECT
         COUNT(*) AS logged_days,
         SUM(CASE WHEN status IN ('PRESENT','LATE','WORK_FROM_HOME') THEN 1 ELSE 0 END) AS present_days,
         ROUND(COALESCE(SUM(work_hours), 0), 2) AS total_hours,
         ROUND(COALESCE(SUM(overtime_hours), 0), 2) AS overtime_hours
       FROM attendance
       WHERE employee_id = ? AND YEAR(attendance_date) = ? AND MONTH(attendance_date) = ?`,
      [empId, attYear, attMonth]
    );

    const [leaveBalances] = await req.db.query(
      `SELECT leave_code, leave_name, is_paid, allocated_days, used_days, remaining_days
       FROM vw_employee_leave_summary
       WHERE employee_id = ? AND leave_year = ?`,
      [empId, attYear]
    );

    const [[latestPayslip]] = await req.db.query(
      `SELECT payroll_id, pay_year, pay_month, gross_salary, total_deductions, unpaid_leave_deduction, net_salary, payroll_status, paid_at
       FROM payroll
       WHERE employee_id = ? AND payroll_status != 'CANCELLED'
       ORDER BY pay_year DESC, pay_month DESC
       LIMIT 1`,
      [empId]
    );

    const [recentAttendance] = await req.db.query(
      `SELECT attendance_date, check_in_time, check_out_time, work_hours, overtime_hours, status
       FROM attendance
       WHERE employee_id = ?
       ORDER BY attendance_date DESC
       LIMIT 10`,
      [empId]
    );

    const [myLeaves] = await req.db.query(
      `SELECT l.leave_id, lt.leave_name, l.start_date, l.end_date, l.total_days, l.status
       FROM leaves l
       INNER JOIN leave_types lt ON l.leave_type_id = lt.leave_type_id
       WHERE l.employee_id = ?
       ORDER BY l.applied_at DESC
       LIMIT 5`,
      [empId]
    );

    return sendSuccess(res, {
      scope: 'EMPLOYEE',
      period: { attYear, attMonth, latestYear, latestMonth },
      kpis: {
        presentDays: Number(empStats?.present_days || 0),
        loggedDays: Number(empStats?.logged_days || 0),
        totalHours: Number(empStats?.total_hours || 0),
        overtimeHours: Number(empStats?.overtime_hours || 0),
        latestNetSalary: Number(latestPayslip?.net_salary || 0),
        totalRemainingPaidLeaves: leaveBalances
          .filter((b) => b.is_paid)
          .reduce((acc, b) => acc + Number(b.remaining_days || 0), 0),
      },
      leaveBalances,
      latestPayslip: latestPayslip || null,
      recentAttendance,
      myLeaves,
    });
  }

  // Executive / HR / Finance / Admin dashboard metrics
  const [[counts]] = await req.db.query(
    `SELECT
       (SELECT COUNT(*) FROM employees WHERE employment_status != 'TERMINATED') AS active_employees,
       (SELECT COUNT(*) FROM employees WHERE employment_status = 'PROBATION') AS probation_employees,
       (SELECT COUNT(*) FROM departments) AS total_departments,
       (SELECT COUNT(*) FROM leaves WHERE status = 'PENDING') AS pending_leaves`
  );

  const [[attRate]] = await req.db.query(
    `SELECT
       COUNT(*) AS total_records,
       SUM(CASE WHEN status IN ('PRESENT','LATE','WORK_FROM_HOME','HALF_DAY') THEN 1 ELSE 0 END) AS present_records,
       ROUND(COALESCE(SUM(overtime_hours), 0), 2) AS total_overtime
     FROM attendance
     WHERE YEAR(attendance_date) = ? AND MONTH(attendance_date) = ?`,
    [attYear, attMonth]
  );

  const [[payrollSummary]] = await req.db.query(
    `SELECT
       COUNT(*) AS processed_count,
       SUM(CASE WHEN payroll_status = 'PAID' THEN 1 ELSE 0 END) AS paid_count,
       ROUND(COALESCE(SUM(gross_salary), 0), 2) AS total_gross,
       ROUND(COALESCE(SUM(net_salary), 0), 2) AS total_net,
       ROUND(COALESCE(SUM(total_deductions + unpaid_leave_deduction), 0), 2) AS total_deductions
     FROM payroll
     WHERE pay_year = ? AND pay_month = ? AND payroll_status != 'CANCELLED'`,
    [latestYear, latestMonth]
  );

  const [deptPayroll] = await req.db.query(
    `SELECT
       d.department_code,
       d.department_name,
       COALESCE(v.employees_paid, 0) AS headcount,
       COALESCE(v.total_gross, 0.00) AS total_gross,
       COALESCE(v.total_net_payroll, 0.00) AS total_net
     FROM departments d
     LEFT JOIN vw_department_payroll_summary v
       ON d.department_id = v.department_id AND v.pay_year = ? AND v.pay_month = ?
     ORDER BY total_net DESC`,
    [latestYear, latestMonth]
  );

  const [monthlyTrend] = await req.db.query(
    `SELECT
       CONCAT(pay_year, '-', LPAD(pay_month, 2, '0')) AS period_label,
       pay_year,
       pay_month,
       ROUND(SUM(gross_salary), 2) AS total_gross,
       ROUND(SUM(net_salary), 2) AS total_net,
       ROUND(SUM(total_deductions + unpaid_leave_deduction), 2) AS total_deductions
     FROM payroll
     WHERE payroll_status != 'CANCELLED'
     GROUP BY pay_year, pay_month
     ORDER BY pay_year ASC, pay_month ASC
     LIMIT 12`
  );

  const [attendanceBreakdown] = await req.db.query(
    `SELECT status, COUNT(*) AS count
     FROM attendance
     WHERE YEAR(attendance_date) = ? AND MONTH(attendance_date) = ?
     GROUP BY status`,
    [attYear, attMonth]
  );

  const [recentPendingLeaves] = await req.db.query(
    `SELECT l.leave_id, CONCAT(e.first_name, ' ', e.last_name) AS employee_name, e.employee_code,
            d.department_name, lt.leave_name, lt.is_paid, l.start_date, l.end_date, l.total_days, l.status
     FROM leaves l
     INNER JOIN employees e ON l.employee_id = e.employee_id
     INNER JOIN departments d ON e.department_id = d.department_id
     INNER JOIN leave_types lt ON l.leave_type_id = lt.leave_type_id
     WHERE l.status = 'PENDING'
     ORDER BY l.applied_at DESC
     LIMIT 6`
  );

  const attendanceRatePct = attRate.total_records > 0
    ? Number(((attRate.present_records / attRate.total_records) * 100).toFixed(1))
    : 0;

  return sendSuccess(res, {
    scope: 'ORGANIZATION',
    period: { latestYear, latestMonth, attYear, attMonth, latestAttDate },
    kpis: {
      activeEmployees: Number(counts.active_employees),
      probationEmployees: Number(counts.probation_employees),
      totalDepartments: Number(counts.total_departments),
      pendingLeaves: Number(counts.pending_leaves),
      attendanceRatePct,
      monthlyOvertimeHours: Number(attRate.total_overtime),
      latestPayrollGross: Number(payrollSummary.total_gross),
      latestPayrollNet: Number(payrollSummary.total_net),
      latestPayrollCount: Number(payrollSummary.processed_count),
      latestPaidCount: Number(payrollSummary.paid_count),
    },
    charts: {
      deptPayroll,
      monthlyTrend,
      attendanceBreakdown,
    },
    recentPendingLeaves,
  });
});

module.exports = { getOverview };
