-- ============================================================================
-- PulsePay HRMS - Payroll & Attendance Management System
-- File: 03_views_and_queries.sql
-- DBMS Lab 2 (SQL Views, Joins, Subqueries, Aggregations)
-- ============================================================================

USE payroll_attendance_db;

-- ----------------------------------------------------------------------------
-- VIEW 1: Employee Directory (Multi-table JOIN across 4 tables)
-- ----------------------------------------------------------------------------
CREATE OR REPLACE VIEW vw_employee_directory AS
SELECT
  e.employee_id,
  e.employee_code,
  CONCAT(e.first_name, ' ', e.last_name) AS full_name,
  e.email,
  e.phone,
  e.hire_date,
  e.employment_status,
  e.employment_type,
  d.department_id,
  d.department_code,
  d.department_name,
  des.designation_id,
  des.title AS designation_title,
  des.grade_level,
  CONCAT(m.first_name, ' ', m.last_name) AS manager_name,
  ss.basic_salary,
  ROUND(
    COALESCE(ss.basic_salary, 0) * (1 + COALESCE(ss.hra_percent, 0) / 100) +
    COALESCE(ss.transport_allowance, 0) +
    COALESCE(ss.medical_allowance, 0) +
    COALESCE(ss.special_allowance, 0),
    2
  ) AS gross_fixed_ctc_monthly
FROM employees e
INNER JOIN departments d ON e.department_id = d.department_id
INNER JOIN designations des ON e.designation_id = des.designation_id
LEFT JOIN employees m ON e.manager_id = m.employee_id
LEFT JOIN salary_structures ss ON ss.employee_id = e.employee_id AND ss.is_active = 1;

-- ----------------------------------------------------------------------------
-- VIEW 2: Monthly Attendance Summary per Employee
-- ----------------------------------------------------------------------------
CREATE OR REPLACE VIEW vw_monthly_attendance_summary AS
SELECT
  a.employee_id,
  e.employee_code,
  CONCAT(e.first_name, ' ', e.last_name) AS employee_name,
  d.department_name,
  YEAR(a.attendance_date) AS att_year,
  MONTH(a.attendance_date) AS att_month,
  COUNT(*) AS total_logged_days,
  SUM(CASE WHEN a.status IN ('PRESENT', 'LATE', 'WORK_FROM_HOME') THEN 1 ELSE 0 END) AS present_days,
  SUM(CASE WHEN a.status = 'HALF_DAY' THEN 1 ELSE 0 END) AS half_days,
  SUM(CASE WHEN a.status = 'ABSENT' THEN 1 ELSE 0 END) AS absent_days,
  SUM(CASE WHEN a.status = 'LATE' THEN 1 ELSE 0 END) AS late_days,
  SUM(CASE WHEN a.status = 'WORK_FROM_HOME' THEN 1 ELSE 0 END) AS wfh_days,
  ROUND(SUM(a.work_hours), 2) AS total_work_hours,
  ROUND(SUM(a.overtime_hours), 2) AS total_overtime_hours
FROM attendance a
INNER JOIN employees e ON a.employee_id = e.employee_id
INNER JOIN departments d ON e.department_id = d.department_id
GROUP BY a.employee_id, e.employee_code, employee_name, d.department_name, YEAR(a.attendance_date), MONTH(a.attendance_date);

-- ----------------------------------------------------------------------------
-- VIEW 3: Department-wise Payroll Summary
-- ----------------------------------------------------------------------------
CREATE OR REPLACE VIEW vw_department_payroll_summary AS
SELECT
  d.department_id,
  d.department_code,
  d.department_name,
  p.pay_year,
  p.pay_month,
  COUNT(p.payroll_id) AS employees_paid,
  ROUND(SUM(p.basic_salary), 2) AS total_basic,
  ROUND(SUM(p.total_allowances), 2) AS total_allowances,
  ROUND(SUM(p.overtime_pay), 2) AS total_overtime_pay,
  ROUND(SUM(p.gross_salary), 2) AS total_gross,
  ROUND(SUM(p.total_deductions + p.unpaid_leave_deduction), 2) AS total_deductions,
  ROUND(SUM(p.net_salary), 2) AS total_net_payroll,
  ROUND(AVG(p.net_salary), 2) AS avg_net_salary
FROM payroll p
INNER JOIN employees e ON p.employee_id = e.employee_id
INNER JOIN departments d ON e.department_id = d.department_id
WHERE p.payroll_status != 'CANCELLED'
GROUP BY d.department_id, d.department_code, d.department_name, p.pay_year, p.pay_month;

-- ----------------------------------------------------------------------------
-- VIEW 4: Employee Leave Summary
-- ----------------------------------------------------------------------------
CREATE OR REPLACE VIEW vw_employee_leave_summary AS
SELECT
  lb.employee_id,
  e.employee_code,
  CONCAT(e.first_name, ' ', e.last_name) AS employee_name,
  lt.leave_code,
  lt.leave_name,
  lt.is_paid,
  lb.leave_year,
  lb.allocated_days,
  lb.used_days,
  lb.remaining_days
FROM leave_balances lb
INNER JOIN employees e ON lb.employee_id = e.employee_id
INNER JOIN leave_types lt ON lb.leave_type_id = lt.leave_type_id;

-- ----------------------------------------------------------------------------
-- VIEW 5: Payroll Payslip Overview
-- ----------------------------------------------------------------------------
CREATE OR REPLACE VIEW vw_payroll_payslip_overview AS
SELECT
  p.payroll_id,
  p.employee_id,
  e.employee_code,
  CONCAT(e.first_name, ' ', e.last_name) AS employee_name,
  e.email,
  e.bank_name,
  e.bank_account_no,
  e.tax_identifier,
  d.department_name,
  des.title AS designation_title,
  p.pay_year,
  p.pay_month,
  p.working_days,
  p.present_days,
  p.paid_leave_days,
  p.unpaid_leave_days,
  p.absent_days,
  p.overtime_hours,
  p.basic_salary,
  p.total_allowances,
  p.overtime_pay,
  p.gross_salary,
  p.total_deductions,
  p.unpaid_leave_deduction,
  p.net_salary,
  p.payroll_status,
  p.payment_reference,
  p.payment_method,
  p.paid_at,
  p.created_at
FROM payroll p
INNER JOIN employees e ON p.employee_id = e.employee_id
INNER JOIN departments d ON e.department_id = d.department_id
INNER JOIN designations des ON e.designation_id = des.designation_id;

-- ----------------------------------------------------------------------------
-- LAB 2 REFERENCE COMPLEX QUERIES (Subqueries, Joins, Aggregates)
-- ----------------------------------------------------------------------------

-- Query A: Employees earning above their own department's average basic salary (Correlated Subquery)
SELECT
  e.employee_code,
  CONCAT(e.first_name, ' ', e.last_name) AS employee_name,
  d.department_name,
  ss.basic_salary
FROM employees e
INNER JOIN departments d ON e.department_id = d.department_id
INNER JOIN salary_structures ss ON ss.employee_id = e.employee_id AND ss.is_active = 1
WHERE ss.basic_salary > (
  SELECT AVG(ss2.basic_salary)
  FROM employees e2
  INNER JOIN salary_structures ss2 ON ss2.employee_id = e2.employee_id AND ss2.is_active = 1
  WHERE e2.department_id = e.department_id
)
ORDER BY d.department_name, ss.basic_salary DESC;

-- Query B: Departments exceeding 40% of monthly proportional budget
SELECT
  d.department_name,
  ROUND(d.budget / 12, 2) AS monthly_budget,
  COALESCE(SUM(p.gross_salary), 0) AS actual_monthly_gross,
  ROUND(COALESCE(SUM(p.gross_salary), 0) / NULLIF(d.budget / 12, 0) * 100, 2) AS utilization_pct
FROM departments d
LEFT JOIN employees e ON d.department_id = e.department_id
LEFT JOIN payroll p ON e.employee_id = p.employee_id AND p.pay_year = 2026 AND p.pay_month = 10
GROUP BY d.department_id, d.department_name, d.budget
HAVING utilization_pct > 40
ORDER BY utilization_pct DESC;

-- Query C: RIGHT JOIN — Ensure all designations (including any vacant bands) report headcount and salary range
SELECT
  des.designation_code,
  des.title,
  des.grade_level,
  COUNT(e.employee_id) AS active_employees,
  COALESCE(MIN(ss.basic_salary), 0.00) AS lowest_actual_basic,
  COALESCE(MAX(ss.basic_salary), 0.00) AS highest_actual_basic
FROM employees e
INNER JOIN salary_structures ss ON e.employee_id = ss.employee_id AND ss.is_active = 1
RIGHT JOIN designations des ON e.designation_id = des.designation_id AND e.employment_status != 'TERMINATED'
GROUP BY des.designation_id, des.designation_code, des.title, des.grade_level
ORDER BY des.grade_level DESC, active_employees DESC;
