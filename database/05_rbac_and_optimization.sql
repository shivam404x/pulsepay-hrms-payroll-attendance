-- ============================================================================
-- PulsePay HRMS - Payroll & Attendance Management System
-- File: 05_rbac_and_optimization.sql
-- DBMS Lab 3 (MySQL Roles, GRANT/REVOKE) & Lab 4 (CTEs, Window Functions, EXPLAIN ANALYZE)
-- ============================================================================

USE payroll_attendance_db;

-- ----------------------------------------------------------------------------
-- PART A: LAB 3 - DATABASE ROLES, USERS, GRANT & REVOKE PERMISSIONS
-- ----------------------------------------------------------------------------
CREATE ROLE IF NOT EXISTS 'role_admin', 'role_hr_manager', 'role_finance_manager', 'role_employee';

-- 1. Admin Role: Full Database Privileges
GRANT ALL PRIVILEGES ON payroll_attendance_db.* TO 'role_admin';

-- 2. HR Manager Role: Workforce, Departments, Designations, Attendance & Leaves
GRANT SELECT, INSERT, UPDATE ON payroll_attendance_db.employees TO 'role_hr_manager';
GRANT SELECT, INSERT, UPDATE ON payroll_attendance_db.departments TO 'role_hr_manager';
GRANT SELECT, INSERT, UPDATE ON payroll_attendance_db.designations TO 'role_hr_manager';
GRANT SELECT, INSERT, UPDATE ON payroll_attendance_db.attendance TO 'role_hr_manager';
GRANT SELECT, INSERT, UPDATE ON payroll_attendance_db.leaves TO 'role_hr_manager';
GRANT SELECT, INSERT, UPDATE ON payroll_attendance_db.leave_balances TO 'role_hr_manager';
GRANT SELECT ON payroll_attendance_db.leave_types TO 'role_hr_manager';
GRANT SELECT ON payroll_attendance_db.payroll TO 'role_hr_manager';
GRANT SELECT, INSERT ON payroll_attendance_db.salary_structures TO 'role_hr_manager';
GRANT INSERT ON payroll_attendance_db.audit_logs TO 'role_hr_manager';
GRANT SELECT ON payroll_attendance_db.vw_employee_directory TO 'role_hr_manager';
GRANT SELECT ON payroll_attendance_db.vw_monthly_attendance_summary TO 'role_hr_manager';
GRANT SELECT ON payroll_attendance_db.vw_department_payroll_summary TO 'role_hr_manager';
GRANT SELECT ON payroll_attendance_db.vw_employee_leave_summary TO 'role_hr_manager';
GRANT EXECUTE ON PROCEDURE payroll_attendance_db.sp_approve_or_reject_leave TO 'role_hr_manager';

-- Demonstrate explicit REVOKE on sensitive delete/payroll permissions for HR
GRANT DELETE ON payroll_attendance_db.employees TO 'role_hr_manager';
REVOKE DELETE ON payroll_attendance_db.employees FROM 'role_hr_manager';

-- 3. Finance Manager Role: Salary Structures, Payroll Engine, Configurable Rules & Disbursements
GRANT SELECT ON payroll_attendance_db.employees TO 'role_finance_manager';
GRANT SELECT ON payroll_attendance_db.departments TO 'role_finance_manager';
GRANT SELECT ON payroll_attendance_db.designations TO 'role_finance_manager';
GRANT SELECT ON payroll_attendance_db.attendance TO 'role_finance_manager';
GRANT SELECT ON payroll_attendance_db.leaves TO 'role_finance_manager';
GRANT SELECT (user_id, username) ON payroll_attendance_db.users TO 'role_finance_manager';
GRANT SELECT, INSERT, UPDATE ON payroll_attendance_db.salary_structures TO 'role_finance_manager';
GRANT SELECT, INSERT, UPDATE, DELETE ON payroll_attendance_db.payroll TO 'role_finance_manager';
GRANT SELECT, INSERT, UPDATE, DELETE ON payroll_attendance_db.payroll_details TO 'role_finance_manager';
GRANT SELECT, INSERT, UPDATE, DELETE ON payroll_attendance_db.payroll_rules TO 'role_finance_manager';
GRANT SELECT, INSERT, UPDATE, DELETE ON payroll_attendance_db.tax_slabs TO 'role_finance_manager';
GRANT SELECT, INSERT ON payroll_attendance_db.audit_logs TO 'role_finance_manager';
GRANT SELECT ON payroll_attendance_db.vw_employee_directory TO 'role_finance_manager';
GRANT SELECT ON payroll_attendance_db.vw_monthly_attendance_summary TO 'role_finance_manager';
GRANT SELECT ON payroll_attendance_db.vw_department_payroll_summary TO 'role_finance_manager';
GRANT SELECT ON payroll_attendance_db.vw_payroll_payslip_overview TO 'role_finance_manager';
GRANT EXECUTE ON PROCEDURE payroll_attendance_db.sp_process_employee_payroll TO 'role_finance_manager';
GRANT EXECUTE ON PROCEDURE payroll_attendance_db.sp_process_department_payroll TO 'role_finance_manager';
GRANT EXECUTE ON PROCEDURE payroll_attendance_db.sp_mark_payroll_paid TO 'role_finance_manager';
GRANT EXECUTE ON FUNCTION payroll_attendance_db.fn_count_working_days TO 'role_finance_manager';
GRANT EXECUTE ON FUNCTION payroll_attendance_db.fn_calculate_progressive_tax TO 'role_finance_manager';

-- 4. Employee Role: Strictly Self-Service Read + Own Attendance/Leave Submission
GRANT SELECT ON payroll_attendance_db.employees TO 'role_employee';
GRANT SELECT ON payroll_attendance_db.departments TO 'role_employee';
GRANT SELECT ON payroll_attendance_db.designations TO 'role_employee';
GRANT SELECT ON payroll_attendance_db.salary_structures TO 'role_employee';
GRANT SELECT, INSERT, UPDATE ON payroll_attendance_db.attendance TO 'role_employee';
GRANT SELECT ON payroll_attendance_db.leave_types TO 'role_employee';
GRANT SELECT ON payroll_attendance_db.leave_balances TO 'role_employee';
GRANT SELECT, INSERT, UPDATE ON payroll_attendance_db.leaves TO 'role_employee';
GRANT SELECT (user_id, username) ON payroll_attendance_db.users TO 'role_employee';
GRANT SELECT ON payroll_attendance_db.payroll TO 'role_employee';
GRANT SELECT ON payroll_attendance_db.payroll_details TO 'role_employee';
GRANT SELECT ON payroll_attendance_db.vw_payroll_payslip_overview TO 'role_employee';
GRANT SELECT ON payroll_attendance_db.vw_monthly_attendance_summary TO 'role_employee';
GRANT SELECT ON payroll_attendance_db.vw_employee_leave_summary TO 'role_employee';

-- Create least-privilege database service accounts per role
CREATE USER IF NOT EXISTS 'pulsepay_admin'@'127.0.0.1' IDENTIFIED BY 'PulsePayRole#2026';
CREATE USER IF NOT EXISTS 'pulsepay_hr'@'127.0.0.1' IDENTIFIED BY 'PulsePayRole#2026';
CREATE USER IF NOT EXISTS 'pulsepay_finance'@'127.0.0.1' IDENTIFIED BY 'PulsePayRole#2026';
CREATE USER IF NOT EXISTS 'pulsepay_emp'@'127.0.0.1' IDENTIFIED BY 'PulsePayRole#2026';

GRANT 'role_admin' TO 'pulsepay_admin'@'127.0.0.1';
GRANT 'role_hr_manager' TO 'pulsepay_hr'@'127.0.0.1';
GRANT 'role_finance_manager' TO 'pulsepay_finance'@'127.0.0.1';
GRANT 'role_employee' TO 'pulsepay_emp'@'127.0.0.1';

SET DEFAULT ROLE 'role_admin' TO 'pulsepay_admin'@'127.0.0.1';
SET DEFAULT ROLE 'role_hr_manager' TO 'pulsepay_hr'@'127.0.0.1';
SET DEFAULT ROLE 'role_finance_manager' TO 'pulsepay_finance'@'127.0.0.1';
SET DEFAULT ROLE 'role_employee' TO 'pulsepay_emp'@'127.0.0.1';

FLUSH PRIVILEGES;

-- ----------------------------------------------------------------------------
-- PART B: LAB 4 - CTEs & WINDOW FUNCTIONS FOR ANALYTICS & REPORTING
-- ----------------------------------------------------------------------------

-- Report 1: Department-wise Salary Expenditure & Company Share (CTE + Window Functions)
WITH dept_spend AS (
  SELECT
    d.department_id,
    d.department_code,
    d.department_name,
    d.budget / 12 AS monthly_budget,
    COUNT(p.payroll_id) AS headcount,
    ROUND(SUM(p.gross_salary), 2) AS total_gross,
    ROUND(SUM(p.total_deductions + p.unpaid_leave_deduction), 2) AS total_deductions,
    ROUND(SUM(p.net_salary), 2) AS total_net,
    ROUND(AVG(p.net_salary), 2) AS avg_net
  FROM departments d
  INNER JOIN employees e ON d.department_id = e.department_id
  INNER JOIN payroll p ON e.employee_id = p.employee_id
  WHERE p.pay_year = 2026 AND p.pay_month = 10 AND p.payroll_status != 'CANCELLED'
  GROUP BY d.department_id, d.department_code, d.department_name, d.budget
)
SELECT
  department_code,
  department_name,
  headcount,
  ROUND(monthly_budget, 2) AS monthly_budget,
  total_gross,
  total_deductions,
  total_net,
  avg_net,
  ROUND(total_net * 100.0 / NULLIF(SUM(total_net) OVER (), 0), 2) AS company_payroll_share_pct,
  RANK() OVER (ORDER BY total_net DESC) AS expenditure_rank
FROM dept_spend
ORDER BY expenditure_rank;

-- Report 2: Top Earners Within Each Department (DENSE_RANK & Partitioned Avg)
WITH emp_comp AS (
  SELECT
    e.employee_id,
    e.employee_code,
    CONCAT(e.first_name, ' ', e.last_name) AS employee_name,
    d.department_name,
    des.title AS designation,
    p.gross_salary,
    p.net_salary
  FROM payroll p
  INNER JOIN employees e ON p.employee_id = e.employee_id
  INNER JOIN departments d ON e.department_id = d.department_id
  INNER JOIN designations des ON e.designation_id = des.designation_id
  WHERE p.pay_year = 2026 AND p.pay_month = 10 AND p.payroll_status != 'CANCELLED'
)
SELECT
  employee_code,
  employee_name,
  department_name,
  designation,
  gross_salary,
  net_salary,
  ROUND(AVG(net_salary) OVER (PARTITION BY department_name), 2) AS dept_avg_net,
  DENSE_RANK() OVER (PARTITION BY department_name ORDER BY net_salary DESC) AS dept_salary_rank
FROM emp_comp
ORDER BY department_name, dept_salary_rank;

-- Report 3: Month-over-Month Payroll Trend with LAG() Window Function
WITH monthly_totals AS (
  SELECT
    pay_year,
    pay_month,
    COUNT(*) AS payroll_count,
    ROUND(SUM(gross_salary), 2) AS total_gross,
    ROUND(SUM(net_salary), 2) AS total_net
  FROM payroll
  WHERE payroll_status != 'CANCELLED'
  GROUP BY pay_year, pay_month
)
SELECT
  pay_year,
  pay_month,
  payroll_count,
  total_gross,
  total_net,
  LAG(total_net) OVER (ORDER BY pay_year, pay_month) AS prev_month_net,
  ROUND(total_net - COALESCE(LAG(total_net) OVER (ORDER BY pay_year, pay_month), total_net), 2) AS mom_variance
FROM monthly_totals
ORDER BY pay_year, pay_month;

-- ----------------------------------------------------------------------------
-- PART C: LAB 4 - EXPLAIN & EXPLAIN ANALYZE QUERY OPTIMIZATION CHECKS
-- ----------------------------------------------------------------------------
EXPLAIN
SELECT
  e.employee_code,
  CONCAT(e.first_name, ' ', e.last_name) AS employee_name,
  COUNT(a.attendance_id) AS logged_days,
  SUM(a.overtime_hours) AS overtime_hours
FROM employees e
INNER JOIN attendance a ON e.employee_id = a.employee_id
WHERE a.attendance_date BETWEEN '2026-10-01' AND '2026-10-31'
  AND e.department_id = 1
GROUP BY e.employee_id, e.employee_code, employee_name;

EXPLAIN ANALYZE
SELECT
  p.payroll_id,
  e.employee_code,
  p.net_salary,
  p.payroll_status
FROM payroll p
INNER JOIN employees e ON p.employee_id = e.employee_id
WHERE p.pay_year = 2026 AND p.pay_month = 10 AND p.payroll_status = 'PAID';
