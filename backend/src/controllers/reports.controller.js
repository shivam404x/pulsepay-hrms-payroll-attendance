const { sendSuccess, asyncHandler } = require('../utils/apiResponse');

const monthlyPayroll = asyncHandler(async (req, res) => {
  // Lab 4: CTE + LAG() Window Function querying Lab 2 View vw_department_payroll_summary
  const [trend] = await req.db.query(
    `WITH monthly_totals AS (
       SELECT
         pay_year,
         pay_month,
         SUM(employees_paid) AS employees_processed,
         ROUND(SUM(total_basic), 2) AS total_basic,
         ROUND(SUM(total_allowances), 2) AS total_allowances,
         ROUND(SUM(total_overtime_pay), 2) AS total_overtime_pay,
         ROUND(SUM(total_gross), 2) AS total_gross,
         ROUND(SUM(total_deductions), 2) AS total_deductions,
         ROUND(SUM(total_net_payroll), 2) AS total_net
       FROM vw_department_payroll_summary
       GROUP BY pay_year, pay_month
     )
     SELECT
       pay_year,
       pay_month,
       CONCAT(pay_year, '-', LPAD(pay_month, 2, '0')) AS period_label,
       employees_processed,
       total_basic,
       total_allowances,
       total_overtime_pay,
       total_gross,
       total_deductions,
       total_net,
       LAG(total_net) OVER (ORDER BY pay_year, pay_month) AS prev_month_net,
       ROUND(total_net - COALESCE(LAG(total_net) OVER (ORDER BY pay_year, pay_month), total_net), 2) AS mom_variance
     FROM monthly_totals
     ORDER BY pay_year DESC, pay_month DESC`
  );

  return sendSuccess(res, trend);
});

const departmentExpenditure = asyncHandler(async (req, res) => {
  const year = Number(req.query.year) || 2026;
  const month = Number(req.query.month) || 10;

  // Lab 4: CTE + Window Functions (RANK, SUM OVER) backed by vw_department_payroll_summary
  const [rows] = await req.db.query(
    `WITH dept_spend AS (
       SELECT
         d.department_id,
         d.department_code,
         d.department_name,
         ROUND(d.budget / 12, 2) AS monthly_budget,
         COALESCE(v.employees_paid, 0) AS headcount,
         COALESCE(v.total_gross, 0.00) AS total_gross,
         COALESCE(v.total_deductions, 0.00) AS total_deductions,
         COALESCE(v.total_net_payroll, 0.00) AS total_net,
         COALESCE(v.avg_net_salary, 0.00) AS avg_net
       FROM departments d
       LEFT JOIN vw_department_payroll_summary v
         ON d.department_id = v.department_id AND v.pay_year = ? AND v.pay_month = ?
     )
     SELECT
       *,
       ROUND(total_gross * 100.0 / NULLIF(monthly_budget, 0), 2) AS budget_utilization_pct,
       ROUND(total_net * 100.0 / NULLIF(SUM(total_net) OVER (), 0), 2) AS payroll_share_pct,
       RANK() OVER (ORDER BY total_net DESC) AS expenditure_rank
     FROM dept_spend
     ORDER BY expenditure_rank ASC`,
    [year, month]
  );

  const [topEarners] = await req.db.query(
    `WITH emp_comp AS (
       SELECT
         e.employee_code,
         CONCAT(e.first_name, ' ', e.last_name) AS employee_name,
         d.department_name,
         des.title AS designation_title,
         p.gross_salary,
         p.net_salary
       FROM payroll p
       INNER JOIN employees e ON p.employee_id = e.employee_id
       INNER JOIN departments d ON e.department_id = d.department_id
       INNER JOIN designations des ON e.designation_id = des.designation_id
       WHERE p.pay_year = ? AND p.pay_month = ? AND p.payroll_status != 'CANCELLED'
     )
     SELECT
       *,
       ROUND(AVG(net_salary) OVER (PARTITION BY department_name), 2) AS dept_avg_net,
       DENSE_RANK() OVER (PARTITION BY department_name ORDER BY net_salary DESC) AS dept_rank
     FROM emp_comp
     ORDER BY department_name ASC, dept_rank ASC`,
    [year, month]
  );

  return sendSuccess(res, {
    period: { year, month },
    departments: rows,
    topEarnersByDepartment: topEarners.filter((r) => r.dept_rank <= 2),
  });
});

const attendanceReport = asyncHandler(async (req, res) => {
  const year = Number(req.query.year) || 2026;
  const month = Number(req.query.month) || 11;

  const [byEmployee] = await req.db.query(
    `WITH att_agg AS (
       SELECT
         e.employee_id,
         e.employee_code,
         CONCAT(e.first_name, ' ', e.last_name) AS employee_name,
         d.department_name,
         COUNT(*) AS logged_days,
         SUM(CASE WHEN a.status IN ('PRESENT','LATE','WORK_FROM_HOME') THEN 1 ELSE 0 END) AS present_days,
         SUM(CASE WHEN a.status = 'HALF_DAY' THEN 1 ELSE 0 END) AS half_days,
         SUM(CASE WHEN a.status = 'ABSENT' THEN 1 ELSE 0 END) AS absent_days,
         SUM(CASE WHEN a.status = 'LATE' THEN 1 ELSE 0 END) AS late_days,
         ROUND(SUM(a.work_hours), 2) AS total_work_hours,
         ROUND(SUM(a.overtime_hours), 2) AS total_overtime_hours
       FROM attendance a
       INNER JOIN employees e ON a.employee_id = e.employee_id
       INNER JOIN departments d ON e.department_id = d.department_id
       WHERE YEAR(a.attendance_date) = ? AND MONTH(a.attendance_date) = ?
       GROUP BY e.employee_id, e.employee_code, employee_name, d.department_name
     )
     SELECT
       *,
       ROUND((present_days + half_days * 0.5) * 100.0 / NULLIF(logged_days, 0), 1) AS attendance_pct,
       DENSE_RANK() OVER (PARTITION BY department_name ORDER BY total_overtime_hours DESC) AS dept_overtime_rank
     FROM att_agg
     ORDER BY attendance_pct DESC, total_overtime_hours DESC`,
    [year, month]
  );

  return sendSuccess(res, { period: { year, month }, records: byEmployee });
});

const explainAnalysis = asyncHandler(async (req, res) => {
  const queries = [
    {
      name: 'Indexed Attendance Date-Range & Department Lookup',
      sql: `SELECT e.employee_code, COUNT(a.attendance_id) AS days, SUM(a.overtime_hours) AS ot
            FROM employees e
            INNER JOIN attendance a ON e.employee_id = a.employee_id
            WHERE a.attendance_date BETWEEN '2026-10-01' AND '2026-10-31' AND e.department_id = 1
            GROUP BY e.employee_id, e.employee_code`,
    },
    {
      name: 'Indexed Monthly Payroll & Status Filter',
      sql: `SELECT p.payroll_id, e.employee_code, p.net_salary, p.payroll_status
            FROM payroll p
            INNER JOIN employees e ON p.employee_id = e.employee_id
            WHERE p.pay_year = 2026 AND p.pay_month = 10 AND p.payroll_status = 'PAID'`,
    },
    {
      name: 'Indexed Leave Overlap Check for Payroll Engine',
      sql: `SELECT employee_id, is_paid, start_date, end_date
            FROM leaves
            WHERE status = 'APPROVED' AND start_date <= '2026-10-31' AND end_date >= '2026-10-01'`,
    },
  ];

  const results = [];
  for (const q of queries) {
    const [plan] = await req.db.query(`EXPLAIN ${q.sql}`);
    const [analyzeRows] = await req.db.query(`EXPLAIN ANALYZE ${q.sql}`);
    const analyzeTree = analyzeRows?.[0]?.EXPLAIN || Object.values(analyzeRows?.[0] || {})[0] || '';
    results.push({
      name: q.name,
      sql: q.sql.replace(/\s+/g, ' ').trim(),
      plan,
      analyzeTree,
    });
  }

  return sendSuccess(res, results);
});

module.exports = {
  monthlyPayroll,
  departmentExpenditure,
  attendanceReport,
  explainAnalysis,
};
