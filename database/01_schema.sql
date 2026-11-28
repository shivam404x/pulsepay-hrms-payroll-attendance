-- ============================================================================
-- PulsePay HRMS - Payroll & Attendance Management System
-- File: 01_schema.sql
-- DBMS Labs Covered: Lab 1 (3NF Database Design) & Lab 2 (DDL) & Lab 4 (Indexes)
-- Target Engine: MySQL 8.0+
-- ============================================================================

CREATE DATABASE IF NOT EXISTS payroll_attendance_db
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE payroll_attendance_db;

SET FOREIGN_KEY_CHECKS = 0;

DROP TABLE IF EXISTS audit_logs;
DROP TABLE IF EXISTS payroll_details;
DROP TABLE IF EXISTS payroll;
DROP TABLE IF EXISTS tax_slabs;
DROP TABLE IF EXISTS payroll_rules;
DROP TABLE IF EXISTS salary_structures;
DROP TABLE IF EXISTS leaves;
DROP TABLE IF EXISTS leave_balances;
DROP TABLE IF EXISTS leave_types;
DROP TABLE IF EXISTS attendance;
DROP TABLE IF EXISTS users;
DROP TABLE IF EXISTS roles;
DROP TABLE IF EXISTS employees;
DROP TABLE IF EXISTS designations;
DROP TABLE IF EXISTS departments;

SET FOREIGN_KEY_CHECKS = 1;

-- ----------------------------------------------------------------------------
-- 1. DEPARTMENTS
-- ----------------------------------------------------------------------------
CREATE TABLE departments (
  department_id INT AUTO_INCREMENT PRIMARY KEY,
  department_code VARCHAR(20) NOT NULL UNIQUE,
  department_name VARCHAR(100) NOT NULL UNIQUE,
  location VARCHAR(100) NOT NULL DEFAULT 'Bengaluru HQ',
  budget DECIMAL(14,2) NOT NULL DEFAULT 0.00,
  manager_employee_id INT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT chk_dept_budget CHECK (budget >= 0)
) ENGINE=InnoDB;

-- ----------------------------------------------------------------------------
-- 2. DESIGNATIONS
-- ----------------------------------------------------------------------------
CREATE TABLE designations (
  designation_id INT AUTO_INCREMENT PRIMARY KEY,
  designation_code VARCHAR(20) NOT NULL UNIQUE,
  title VARCHAR(100) NOT NULL UNIQUE,
  grade_level VARCHAR(20) NOT NULL,
  min_salary DECIMAL(12,2) NOT NULL,
  max_salary DECIMAL(12,2) NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT chk_desig_salary_band CHECK (min_salary >= 0 AND max_salary >= min_salary)
) ENGINE=InnoDB;

-- ----------------------------------------------------------------------------
-- 3. EMPLOYEES
-- ----------------------------------------------------------------------------
CREATE TABLE employees (
  employee_id INT AUTO_INCREMENT PRIMARY KEY,
  employee_code VARCHAR(20) NOT NULL UNIQUE,
  first_name VARCHAR(60) NOT NULL,
  last_name VARCHAR(60) NOT NULL,
  email VARCHAR(150) NOT NULL UNIQUE,
  phone VARCHAR(25) NOT NULL,
  hire_date DATE NOT NULL,
  employment_status ENUM('ACTIVE', 'ON_LEAVE', 'PROBATION', 'TERMINATED') NOT NULL DEFAULT 'ACTIVE',
  employment_type ENUM('FULL_TIME', 'CONTRACT', 'INTERN') NOT NULL DEFAULT 'FULL_TIME',
  department_id INT NOT NULL,
  designation_id INT NOT NULL,
  manager_id INT NULL,
  bank_account_no VARCHAR(40) NOT NULL,
  bank_name VARCHAR(80) NOT NULL,
  ifsc_or_routing VARCHAR(30) NOT NULL,
  tax_identifier VARCHAR(30) NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_emp_dept FOREIGN KEY (department_id) REFERENCES departments(department_id)
    ON UPDATE CASCADE ON DELETE RESTRICT,
  CONSTRAINT fk_emp_desig FOREIGN KEY (designation_id) REFERENCES designations(designation_id)
    ON UPDATE CASCADE ON DELETE RESTRICT,
  CONSTRAINT fk_emp_manager FOREIGN KEY (manager_id) REFERENCES employees(employee_id)
    ON UPDATE CASCADE ON DELETE SET NULL
) ENGINE=InnoDB;

-- Add circular FK for department head after employees table exists
ALTER TABLE departments
  ADD CONSTRAINT fk_dept_manager FOREIGN KEY (manager_employee_id) REFERENCES employees(employee_id)
    ON UPDATE CASCADE ON DELETE SET NULL;

-- ----------------------------------------------------------------------------
-- 4. ROLES
-- ----------------------------------------------------------------------------
CREATE TABLE roles (
  role_id INT AUTO_INCREMENT PRIMARY KEY,
  role_name ENUM('ADMIN', 'HR_MANAGER', 'FINANCE_MANAGER', 'EMPLOYEE') NOT NULL UNIQUE,
  description VARCHAR(255) NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

-- ----------------------------------------------------------------------------
-- 5. USERS
-- ----------------------------------------------------------------------------
CREATE TABLE users (
  user_id INT AUTO_INCREMENT PRIMARY KEY,
  employee_id INT NULL UNIQUE,
  username VARCHAR(60) NOT NULL UNIQUE,
  email VARCHAR(150) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  role_id INT NOT NULL,
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  last_login_at TIMESTAMP NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_user_emp FOREIGN KEY (employee_id) REFERENCES employees(employee_id)
    ON UPDATE CASCADE ON DELETE SET NULL,
  CONSTRAINT fk_user_role FOREIGN KEY (role_id) REFERENCES roles(role_id)
    ON UPDATE CASCADE ON DELETE RESTRICT
) ENGINE=InnoDB;

-- ----------------------------------------------------------------------------
-- 6. ATTENDANCE
-- ----------------------------------------------------------------------------
CREATE TABLE attendance (
  attendance_id BIGINT AUTO_INCREMENT PRIMARY KEY,
  employee_id INT NOT NULL,
  attendance_date DATE NOT NULL,
  check_in_time TIME NULL,
  check_out_time TIME NULL,
  work_hours DECIMAL(5,2) NOT NULL DEFAULT 0.00,
  overtime_hours DECIMAL(5,2) NOT NULL DEFAULT 0.00,
  status ENUM('PRESENT', 'ABSENT', 'HALF_DAY', 'LATE', 'WORK_FROM_HOME', 'ON_LEAVE', 'HOLIDAY') NOT NULL DEFAULT 'PRESENT',
  remarks VARCHAR(255) NULL,
  marked_by_user_id INT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT uq_attendance_emp_date UNIQUE (employee_id, attendance_date),
  CONSTRAINT chk_att_hours CHECK (work_hours >= 0 AND overtime_hours >= 0),
  CONSTRAINT fk_att_emp FOREIGN KEY (employee_id) REFERENCES employees(employee_id)
    ON UPDATE CASCADE ON DELETE CASCADE,
  CONSTRAINT fk_att_marked_by FOREIGN KEY (marked_by_user_id) REFERENCES users(user_id)
    ON UPDATE CASCADE ON DELETE SET NULL
) ENGINE=InnoDB;

-- ----------------------------------------------------------------------------
-- 7. LEAVE TYPES
-- ----------------------------------------------------------------------------
CREATE TABLE leave_types (
  leave_type_id INT AUTO_INCREMENT PRIMARY KEY,
  leave_code VARCHAR(20) NOT NULL UNIQUE,
  leave_name VARCHAR(80) NOT NULL UNIQUE,
  is_paid TINYINT(1) NOT NULL DEFAULT 1,
  annual_quota INT NOT NULL DEFAULT 12,
  requires_approval TINYINT(1) NOT NULL DEFAULT 1,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT chk_leave_quota CHECK (annual_quota >= 0)
) ENGINE=InnoDB;

-- ----------------------------------------------------------------------------
-- 8. LEAVE BALANCES
-- ----------------------------------------------------------------------------
CREATE TABLE leave_balances (
  balance_id INT AUTO_INCREMENT PRIMARY KEY,
  employee_id INT NOT NULL,
  leave_type_id INT NOT NULL,
  leave_year SMALLINT NOT NULL,
  allocated_days DECIMAL(5,2) NOT NULL DEFAULT 0.00,
  used_days DECIMAL(5,2) NOT NULL DEFAULT 0.00,
  remaining_days DECIMAL(5,2) GENERATED ALWAYS AS (allocated_days - used_days) STORED,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT uq_leave_balance UNIQUE (employee_id, leave_type_id, leave_year),
  CONSTRAINT chk_lb_days CHECK (allocated_days >= 0 AND used_days >= 0),
  CONSTRAINT fk_lb_emp FOREIGN KEY (employee_id) REFERENCES employees(employee_id)
    ON UPDATE CASCADE ON DELETE CASCADE,
  CONSTRAINT fk_lb_type FOREIGN KEY (leave_type_id) REFERENCES leave_types(leave_type_id)
    ON UPDATE CASCADE ON DELETE RESTRICT
) ENGINE=InnoDB;

-- ----------------------------------------------------------------------------
-- 9. LEAVES
-- ----------------------------------------------------------------------------
CREATE TABLE leaves (
  leave_id INT AUTO_INCREMENT PRIMARY KEY,
  employee_id INT NOT NULL,
  leave_type_id INT NOT NULL,
  start_date DATE NOT NULL,
  end_date DATE NOT NULL,
  total_days DECIMAL(5,2) NOT NULL,
  is_paid TINYINT(1) NOT NULL DEFAULT 1,
  reason TEXT NOT NULL,
  status ENUM('PENDING', 'APPROVED', 'REJECTED', 'CANCELLED') NOT NULL DEFAULT 'PENDING',
  applied_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  reviewed_by_user_id INT NULL,
  reviewed_at TIMESTAMP NULL,
  review_comment VARCHAR(255) NULL,
  CONSTRAINT chk_leave_dates CHECK (end_date >= start_date AND total_days > 0),
  CONSTRAINT fk_leave_emp FOREIGN KEY (employee_id) REFERENCES employees(employee_id)
    ON UPDATE CASCADE ON DELETE CASCADE,
  CONSTRAINT fk_leave_type FOREIGN KEY (leave_type_id) REFERENCES leave_types(leave_type_id)
    ON UPDATE CASCADE ON DELETE RESTRICT,
  CONSTRAINT fk_leave_reviewer FOREIGN KEY (reviewed_by_user_id) REFERENCES users(user_id)
    ON UPDATE CASCADE ON DELETE SET NULL
) ENGINE=InnoDB;

-- ----------------------------------------------------------------------------
-- 10. SALARY STRUCTURES
-- ----------------------------------------------------------------------------
CREATE TABLE salary_structures (
  structure_id INT AUTO_INCREMENT PRIMARY KEY,
  employee_id INT NOT NULL,
  effective_from DATE NOT NULL,
  effective_to DATE NULL,
  basic_salary DECIMAL(12,2) NOT NULL,
  hra_percent DECIMAL(5,2) NOT NULL DEFAULT 40.00,
  transport_allowance DECIMAL(10,2) NOT NULL DEFAULT 0.00,
  medical_allowance DECIMAL(10,2) NOT NULL DEFAULT 0.00,
  special_allowance DECIMAL(10,2) NOT NULL DEFAULT 0.00,
  overtime_hourly_rate DECIMAL(10,2) NOT NULL DEFAULT 0.00,
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  created_by_user_id INT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT chk_ss_amounts CHECK (
    basic_salary > 0 AND hra_percent >= 0 AND transport_allowance >= 0 AND
    medical_allowance >= 0 AND special_allowance >= 0 AND overtime_hourly_rate >= 0
  ),
  CONSTRAINT fk_ss_emp FOREIGN KEY (employee_id) REFERENCES employees(employee_id)
    ON UPDATE CASCADE ON DELETE CASCADE,
  CONSTRAINT fk_ss_creator FOREIGN KEY (created_by_user_id) REFERENCES users(user_id)
    ON UPDATE CASCADE ON DELETE SET NULL
) ENGINE=InnoDB;

-- ----------------------------------------------------------------------------
-- 11. CONFIGURABLE PAYROLL RULES (No hardcoded statutory assumptions)
-- ----------------------------------------------------------------------------
CREATE TABLE payroll_rules (
  rule_id INT AUTO_INCREMENT PRIMARY KEY,
  rule_code VARCHAR(30) NOT NULL UNIQUE,
  rule_name VARCHAR(100) NOT NULL,
  rule_type ENUM('EARNING', 'DEDUCTION') NOT NULL,
  calculation_mode ENUM('PERCENT_OF_BASIC', 'PERCENT_OF_GROSS', 'FIXED', 'PROGRESSIVE_TAX_SLAB') NOT NULL,
  rate_value DECIMAL(10,4) NOT NULL DEFAULT 0.0000,
  threshold_amount DECIMAL(12,2) NOT NULL DEFAULT 0.00,
  is_mandatory TINYINT(1) NOT NULL DEFAULT 1,
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  description VARCHAR(255) NULL,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT chk_rule_val CHECK (rate_value >= 0 AND threshold_amount >= 0)
) ENGINE=InnoDB;

-- ----------------------------------------------------------------------------
-- 12. CONFIGURABLE PROGRESSIVE TAX SLABS
-- ----------------------------------------------------------------------------
CREATE TABLE tax_slabs (
  slab_id INT AUTO_INCREMENT PRIMARY KEY,
  slab_name VARCHAR(80) NOT NULL,
  min_annual_income DECIMAL(14,2) NOT NULL,
  max_annual_income DECIMAL(14,2) NULL,
  tax_rate_percent DECIMAL(5,2) NOT NULL,
  fixed_surcharge DECIMAL(12,2) NOT NULL DEFAULT 0.00,
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT chk_slab_range CHECK (
    min_annual_income >= 0 AND
    (max_annual_income IS NULL OR max_annual_income > min_annual_income) AND
    tax_rate_percent >= 0 AND tax_rate_percent <= 100
  )
) ENGINE=InnoDB;

-- ----------------------------------------------------------------------------
-- 13. PAYROLL (Unique per employee + year + month)
-- ----------------------------------------------------------------------------
CREATE TABLE payroll (
  payroll_id INT AUTO_INCREMENT PRIMARY KEY,
  employee_id INT NOT NULL,
  pay_year SMALLINT NOT NULL,
  pay_month TINYINT NOT NULL,
  working_days INT NOT NULL,
  present_days DECIMAL(5,2) NOT NULL DEFAULT 0.00,
  paid_leave_days DECIMAL(5,2) NOT NULL DEFAULT 0.00,
  unpaid_leave_days DECIMAL(5,2) NOT NULL DEFAULT 0.00,
  absent_days DECIMAL(5,2) NOT NULL DEFAULT 0.00,
  overtime_hours DECIMAL(6,2) NOT NULL DEFAULT 0.00,
  basic_salary DECIMAL(12,2) NOT NULL,
  total_allowances DECIMAL(12,2) NOT NULL DEFAULT 0.00,
  overtime_pay DECIMAL(12,2) NOT NULL DEFAULT 0.00,
  gross_salary DECIMAL(12,2) NOT NULL,
  total_deductions DECIMAL(12,2) NOT NULL DEFAULT 0.00,
  unpaid_leave_deduction DECIMAL(12,2) NOT NULL DEFAULT 0.00,
  net_salary DECIMAL(12,2) NOT NULL,
  payroll_status ENUM('DRAFT', 'PROCESSED', 'PAID', 'CANCELLED') NOT NULL DEFAULT 'PROCESSED',
  payment_reference VARCHAR(100) NULL,
  payment_method ENUM('BANK_TRANSFER', 'NEFT', 'RTGS', 'ACH', 'CHEQUE') NULL,
  paid_at TIMESTAMP NULL,
  processed_by_user_id INT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT uq_payroll_emp_period UNIQUE (employee_id, pay_year, pay_month),
  CONSTRAINT chk_payroll_period CHECK (pay_month BETWEEN 1 AND 12 AND pay_year BETWEEN 2000 AND 2100),
  CONSTRAINT chk_payroll_amounts CHECK (gross_salary >= 0 AND total_deductions >= 0 AND net_salary >= 0),
  CONSTRAINT fk_payroll_emp FOREIGN KEY (employee_id) REFERENCES employees(employee_id)
    ON UPDATE CASCADE ON DELETE RESTRICT,
  CONSTRAINT fk_payroll_proc_by FOREIGN KEY (processed_by_user_id) REFERENCES users(user_id)
    ON UPDATE CASCADE ON DELETE SET NULL
) ENGINE=InnoDB;

-- ----------------------------------------------------------------------------
-- 14. PAYROLL DETAILS (Itemized Earnings & Deductions)
-- ----------------------------------------------------------------------------
CREATE TABLE payroll_details (
  detail_id BIGINT AUTO_INCREMENT PRIMARY KEY,
  payroll_id INT NOT NULL,
  rule_id INT NULL,
  component_name VARCHAR(100) NOT NULL,
  component_type ENUM('EARNING', 'DEDUCTION') NOT NULL,
  calculation_basis VARCHAR(120) NOT NULL,
  amount DECIMAL(12,2) NOT NULL,
  CONSTRAINT chk_pd_amount CHECK (amount >= 0),
  CONSTRAINT fk_pd_payroll FOREIGN KEY (payroll_id) REFERENCES payroll(payroll_id)
    ON UPDATE CASCADE ON DELETE CASCADE,
  CONSTRAINT fk_pd_rule FOREIGN KEY (rule_id) REFERENCES payroll_rules(rule_id)
    ON UPDATE CASCADE ON DELETE SET NULL
) ENGINE=InnoDB;

-- ----------------------------------------------------------------------------
-- 15. AUDIT LOGS (Lab 3: Security & Trigger Auditing)
-- ----------------------------------------------------------------------------
CREATE TABLE audit_logs (
  audit_id BIGINT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NULL,
  action VARCHAR(60) NOT NULL,
  table_name VARCHAR(60) NOT NULL,
  record_id VARCHAR(60) NOT NULL,
  old_values JSON NULL,
  new_values JSON NULL,
  ip_address VARCHAR(45) NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_audit_user FOREIGN KEY (user_id) REFERENCES users(user_id)
    ON UPDATE CASCADE ON DELETE SET NULL
) ENGINE=InnoDB;

-- ----------------------------------------------------------------------------
-- LAB 4: PERFORMANCE INDEXES
-- ----------------------------------------------------------------------------
CREATE INDEX idx_emp_dept_status ON employees (department_id, employment_status);
CREATE INDEX idx_emp_name ON employees (last_name, first_name);
CREATE INDEX idx_att_date_status ON attendance (attendance_date, status);
CREATE INDEX idx_att_emp_date ON attendance (employee_id, attendance_date);
CREATE INDEX idx_leaves_emp_status ON leaves (employee_id, status, start_date, end_date);
CREATE INDEX idx_leaves_status_dates ON leaves (status, start_date, end_date);
CREATE INDEX idx_ss_emp_active ON salary_structures (employee_id, is_active, effective_from);
CREATE INDEX idx_payroll_period_status ON payroll (pay_year, pay_month, payroll_status);
CREATE INDEX idx_pd_payroll_type ON payroll_details (payroll_id, component_type);
CREATE INDEX idx_audit_table_time ON audit_logs (table_name, created_at);
