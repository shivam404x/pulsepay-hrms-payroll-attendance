-- ============================================================================
-- PulsePay HRMS - Payroll & Attendance Management System
-- File: 02_seed.sql
-- DBMS Lab 2 (DML): Realistic IT Company Sample Data (32 Employees)
-- Default demo password for all seeded accounts: Password@123
-- ============================================================================

USE payroll_attendance_db;

-- ----------------------------------------------------------------------------
-- 1. ROLES
-- ----------------------------------------------------------------------------
INSERT INTO roles (role_id, role_name, description) VALUES
  (1, 'ADMIN', 'Full system access across all HR, Finance, Payroll, Users and System Settings'),
  (2, 'HR_MANAGER', 'Manage employees, departments, designations, attendance and leave approvals'),
  (3, 'FINANCE_MANAGER', 'Manage salary structures, payroll rules, tax slabs, payroll runs and disbursements'),
  (4, 'EMPLOYEE', 'Self-service access to own profile, attendance, leave requests and payslips');

-- ----------------------------------------------------------------------------
-- 2. DEPARTMENTS
-- ----------------------------------------------------------------------------
INSERT INTO departments (department_id, department_code, department_name, location, budget) VALUES
  (1, 'ENG', 'Platform Engineering', 'Bengaluru HQ - Tower A', 36000000.00),
  (2, 'DATA', 'Data & AI Labs', 'Bengaluru HQ - Tower B', 18500000.00),
  (3, 'PROD', 'Product & UX Design', 'Hyderabad Hub', 12000000.00),
  (4, 'OPS', 'Cloud & DevSecOps', 'Pune Tech Park', 14000000.00),
  (5, 'HR', 'People & Talent', 'Bengaluru HQ - Tower A', 7500000.00),
  (6, 'FIN', 'Finance & Payroll', 'Bengaluru HQ - Tower A', 8500000.00);

-- ----------------------------------------------------------------------------
-- 3. DESIGNATIONS
-- ----------------------------------------------------------------------------
INSERT INTO designations (designation_id, designation_code, title, grade_level, min_salary, max_salary) VALUES
  (1, 'ENG_MGR', 'Engineering Manager', 'L6', 140000.00, 240000.00),
  (2, 'TECH_LEAD', 'Technical Lead', 'L5', 110000.00, 185000.00),
  (3, 'SR_SWE', 'Senior Software Engineer', 'L4', 80000.00, 145000.00),
  (4, 'SWE2', 'Software Engineer II', 'L3', 55000.00, 95000.00),
  (5, 'SWE1', 'Software Engineer I', 'L2', 38000.00, 65000.00),
  (6, 'DATA_SCI', 'Senior Data Scientist', 'L4', 85000.00, 155000.00),
  (7, 'PROD_MGR', 'Product Manager', 'L5', 95000.00, 165000.00),
  (8, 'UI_UX', 'Senior Product Designer', 'L4', 70000.00, 125000.00),
  (9, 'HR_MGR', 'HR Manager', 'L5', 75000.00, 130000.00),
  (10, 'FIN_MGR', 'Finance Manager', 'L5', 85000.00, 150000.00);

-- ----------------------------------------------------------------------------
-- 4. EMPLOYEES (32 Realistic IT Company Employees)
-- ----------------------------------------------------------------------------
INSERT INTO employees (
  employee_id, employee_code, first_name, last_name, email, phone, hire_date,
  employment_status, employment_type, department_id, designation_id, manager_id,
  bank_account_no, bank_name, ifsc_or_routing, tax_identifier
) VALUES
  (1,  'EMP001', 'Aarav',     'Mehta',       'aarav.mehta@pulsepay.io',       '+91-98450-10001', '2021-02-15', 'ACTIVE', 'FULL_TIME', 1, 1, NULL, 'HDFC001122001', 'HDFC Bank',  'HDFC0000240', 'ABCPM1001A'),
  (2,  'EMP002', 'Priya',     'Nair',        'priya.nair@pulsepay.io',        '+91-98450-10002', '2021-04-01', 'ACTIVE', 'FULL_TIME', 5, 9, NULL, 'ICIC004455002', 'ICICI Bank', 'ICIC0000105', 'ADEPN1002B'),
  (3,  'EMP003', 'Rohan',     'Kulkarni',    'rohan.kulkarni@pulsepay.io',    '+91-98450-10003', '2021-06-10', 'ACTIVE', 'FULL_TIME', 6, 10, NULL, 'AXIS007788003', 'Axis Bank',  'UTIB0000089', 'AFKPK1003C'),
  (4,  'EMP004', 'Ananya',    'Sharma',      'ananya.sharma@pulsepay.io',     '+91-98450-10004', '2022-01-12', 'ACTIVE', 'FULL_TIME', 1, 2, 1,    'HDFC001122004', 'HDFC Bank',  'HDFC0000240', 'AGHPS1004D'),
  (5,  'EMP005', 'Vikram',    'Reddy',       'vikram.reddy@pulsepay.io',      '+91-98450-10005', '2022-03-07', 'ACTIVE', 'FULL_TIME', 2, 1, NULL, 'SBIN002233005', 'SBI',        'SBIN0004120', 'AHIPR1005E'),
  (6,  'EMP006', 'Sneha',     'Iyer',        'sneha.iyer@pulsepay.io',        '+91-98450-10006', '2022-05-19', 'ACTIVE', 'FULL_TIME', 3, 7, NULL, 'KOTK003344006', 'Kotak Bank', 'KKBK0000422', 'AJKPS1006F'),
  (7,  'EMP007', 'Karthik',   'Subramanian', 'karthik.sub@pulsepay.io',       '+91-98450-10007', '2022-07-04', 'ACTIVE', 'FULL_TIME', 4, 2, NULL, 'HDFC001122007', 'HDFC Bank',  'HDFC0000240', 'AKLPS1007G'),
  (8,  'EMP008', 'Meera',     'Joshi',       'meera.joshi@pulsepay.io',       '+91-98450-10008', '2022-08-22', 'ACTIVE', 'FULL_TIME', 1, 3, 4,    'ICIC004455008', 'ICICI Bank', 'ICIC0000105', 'AMNPJ1008H'),
  (9,  'EMP009', 'Siddharth', 'Verma',       'siddharth.verma@pulsepay.io',   '+91-98450-10009', '2022-10-10', 'ACTIVE', 'FULL_TIME', 1, 3, 4,    'AXIS007788009', 'Axis Bank',  'UTIB0000089', 'ANOPV1009J'),
  (10, 'EMP010', 'Divya',     'Menon',       'divya.menon@pulsepay.io',       '+91-98450-10010', '2023-01-09', 'ACTIVE', 'FULL_TIME', 2, 6, 5,    'HDFC001122010', 'HDFC Bank',  'HDFC0000240', 'APQPM1010K'),
  (11, 'EMP011', 'Arjun',     'Desai',       'arjun.desai@pulsepay.io',       '+91-98450-10011', '2023-02-20', 'ACTIVE', 'FULL_TIME', 1, 4, 4,    'SBIN002233011', 'SBI',        'SBIN0004120', 'ARSPD1011L'),
  (12, 'EMP012', 'Kavya',     'Rao',         'kavya.rao@pulsepay.io',         '+91-98450-10012', '2023-04-03', 'ACTIVE', 'FULL_TIME', 3, 8, 6,    'ICIC004455012', 'ICICI Bank', 'ICIC0000105', 'ASTPR1012M'),
  (13, 'EMP013', 'Nikhil',    'Patel',       'nikhil.patel@pulsepay.io',      '+91-98450-10013', '2023-05-15', 'ACTIVE', 'FULL_TIME', 4, 3, 7,    'KOTK003344013', 'Kotak Bank', 'KKBK0000422', 'AUVPP1013N'),
  (14, 'EMP014', 'Pooja',     'Bansal',      'pooja.bansal@pulsepay.io',      '+91-98450-10014', '2023-06-26', 'ACTIVE', 'FULL_TIME', 1, 4, 4,    'HDFC001122014', 'HDFC Bank',  'HDFC0000240', 'AWXPB1014P'),
  (15, 'EMP015', 'Rahul',     'Chatterjee',  'rahul.chatterjee@pulsepay.io',  '+91-98450-10015', '2023-08-07', 'ACTIVE', 'FULL_TIME', 2, 6, 5,    'AXIS007788015', 'Axis Bank',  'UTIB0000089', 'AYZPC1015Q'),
  (16, 'EMP016', 'Ishita',    'Kapoor',      'ishita.kapoor@pulsepay.io',     '+91-98450-10016', '2023-09-18', 'ACTIVE', 'FULL_TIME', 5, 4, 2,    'ICIC004455016', 'ICICI Bank', 'ICIC0000105', 'BBCPK1016R'),
  (17, 'EMP017', 'Aditya',    'Sinha',       'aditya.sinha@pulsepay.io',      '+91-98450-10017', '2023-11-06', 'ACTIVE', 'FULL_TIME', 1, 4, 1,    'HDFC001122017', 'HDFC Bank',  'HDFC0000240', 'BDEPs1017S'),
  (18, 'EMP018', 'Neha',      'Agarwal',     'neha.agarwal@pulsepay.io',      '+91-98450-10018', '2024-01-08', 'ACTIVE', 'FULL_TIME', 6, 4, 3,    'SBIN002233018', 'SBI',        'SBIN0004120', 'BFGPA1018T'),
  (19, 'EMP019', 'Manish',    'Tiwari',      'manish.tiwari@pulsepay.io',     '+91-98450-10019', '2024-02-19', 'ACTIVE', 'FULL_TIME', 4, 4, 7,    'KOTK003344019', 'Kotak Bank', 'KKBK0000422', 'BHIPT1019U'),
  (20, 'EMP020', 'Riya',      'Malhotra',    'riya.malhotra@pulsepay.io',     '+91-98450-10020', '2024-04-01', 'ACTIVE', 'FULL_TIME', 3, 8, 6,    'HDFC001122020', 'HDFC Bank',  'HDFC0000240', 'BJKPM1020V'),
  (21, 'EMP021', 'Varun',     'Khanna',      'varun.khanna@pulsepay.io',      '+91-98450-10021', '2024-05-13', 'ACTIVE', 'FULL_TIME', 1, 5, 4,    'ICIC004455021', 'ICICI Bank', 'ICIC0000105', 'BLMPK1021W'),
  (22, 'EMP022', 'Tanvi',     'Gokhale',     'tanvi.gokhale@pulsepay.io',     '+91-98450-10022', '2024-06-24', 'ACTIVE', 'FULL_TIME', 2, 4, 5,    'AXIS007788022', 'Axis Bank',  'UTIB0000089', 'BNOPG1022X'),
  (23, 'EMP023', 'Pranav',    'Bhatt',       'pranav.bhatt@pulsepay.io',      '+91-98450-10023', '2024-08-05', 'ACTIVE', 'FULL_TIME', 1, 5, 1,    'HDFC001122023', 'HDFC Bank',  'HDFC0000240', 'BPQPB1023Y'),
  (24, 'EMP024', 'Shruti',    'Kamble',      'shruti.kamble@pulsepay.io',     '+91-98450-10024', '2024-09-16', 'ACTIVE', 'FULL_TIME', 4, 5, 7,    'SBIN002233024', 'SBI',        'SBIN0004120', 'BRSPK1024Z'),
  (25, 'EMP025', 'Harsh',     'Vardhan',     'harsh.vardhan@pulsepay.io',     '+91-98450-10025', '2024-11-04', 'ACTIVE', 'FULL_TIME', 1, 4, 4,    'KOTK003344025', 'Kotak Bank', 'KKBK0000422', 'BTUPV1025A'),
  (26, 'EMP026', 'Nandini',   'Pillai',      'nandini.pillai@pulsepay.io',    '+91-98450-10026', '2025-01-13', 'ACTIVE', 'FULL_TIME', 6, 4, 3,    'HDFC001122026', 'HDFC Bank',  'HDFC0000240', 'BVWPP1026B'),
  (27, 'EMP027', 'Gaurav',    'Saxena',      'gaurav.saxena@pulsepay.io',     '+91-98450-10027', '2025-03-03', 'ACTIVE', 'FULL_TIME', 2, 5, 5,    'ICIC004455027', 'ICICI Bank', 'ICIC0000105', 'BXYPS1027C'),
  (28, 'EMP028', 'Sanya',     'Mirza',       'sanya.mirza@pulsepay.io',       '+91-98450-10028', '2025-05-12', 'ACTIVE', 'FULL_TIME', 3, 5, 6,    'AXIS007788028', 'Axis Bank',  'UTIB0000089', 'CAAPM1028D'),
  (29, 'EMP029', 'Deepak',    'Chawla',      'deepak.chawla@pulsepay.io',     '+91-98450-10029', '2025-07-07', 'ACTIVE', 'FULL_TIME', 1, 3, 1,    'HDFC001122029', 'HDFC Bank',  'HDFC0000240', 'CBBPC1029E'),
  (30, 'EMP030', 'Komal',     'Rathore',     'komal.rathore@pulsepay.io',     '+91-98450-10030', '2025-09-15', 'ACTIVE', 'FULL_TIME', 5, 5, 2,    'SBIN002233030', 'SBI',        'SBIN0004120', 'CCCPR1030F'),
  (31, 'EMP031', 'Devansh',   'Sengupta',    'devansh.sengupta@pulsepay.io',  '+91-98450-10031', '2026-06-01', 'PROBATION', 'FULL_TIME', 1, 5, 4, 'KOTK003344031', 'Kotak Bank', 'KKBK0000422', 'CDDPS1031G'),
  (32, 'EMP032', 'Zoya',      'Siddiqui',    'zoya.siddiqui@pulsepay.io',     '+91-98450-10032', '2026-08-03', 'PROBATION', 'CONTRACT',  2, 5, 5, 'HDFC001122032', 'HDFC Bank',  'HDFC0000240', 'CEEPS1032H');

-- Assign department heads
UPDATE departments SET manager_employee_id = 1 WHERE department_id = 1;
UPDATE departments SET manager_employee_id = 5 WHERE department_id = 2;
UPDATE departments SET manager_employee_id = 6 WHERE department_id = 3;
UPDATE departments SET manager_employee_id = 7 WHERE department_id = 4;
UPDATE departments SET manager_employee_id = 2 WHERE department_id = 5;
UPDATE departments SET manager_employee_id = 3 WHERE department_id = 6;

-- ----------------------------------------------------------------------------
-- 5. USERS (RBAC Accounts - setupDb.js refreshes bcrypt hashes for Password@123)
-- Pre-seeded bcrypt hash below corresponds to 'Password@123'
-- ----------------------------------------------------------------------------
INSERT INTO users (user_id, employee_id, username, email, password_hash, role_id, is_active) VALUES
  (1, 1,  'admin',           'admin@pulsepay.io',           '$2b$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy', 1, 1),
  (2, 2,  'priya.hr',        'priya.nair@pulsepay.io',      '$2b$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy', 2, 1),
  (3, 3,  'rohan.finance',   'rohan.kulkarni@pulsepay.io',  '$2b$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy', 3, 1),
  (4, 4,  'ananya.sharma',   'ananya.sharma@pulsepay.io',   '$2b$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy', 4, 1),
  (5, 8,  'meera.joshi',     'meera.joshi@pulsepay.io',     '$2b$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy', 4, 1),
  (6, 10, 'divya.menon',     'divya.menon@pulsepay.io',     '$2b$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy', 4, 1),
  (7, 11, 'arjun.desai',     'arjun.desai@pulsepay.io',     '$2b$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy', 4, 1),
  (8, 12, 'kavya.rao',       'kavya.rao@pulsepay.io',       '$2b$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy', 4, 1),
  (9, 13, 'nikhil.patel',    'nikhil.patel@pulsepay.io',    '$2b$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy', 4, 1),
  (10, 16, 'ishita.kapoor',  'ishita.kapoor@pulsepay.io',   '$2b$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy', 2, 1),
  (11, 18, 'neha.agarwal',   'neha.agarwal@pulsepay.io',    '$2b$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy', 3, 1),
  (12, 21, 'varun.khanna',   'varun.khanna@pulsepay.io',    '$2b$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy', 4, 1);

-- ----------------------------------------------------------------------------
-- 6. LEAVE TYPES & 2026 BALANCES FOR ALL 32 EMPLOYEES
-- ----------------------------------------------------------------------------
INSERT INTO leave_types (leave_type_id, leave_code, leave_name, is_paid, annual_quota, requires_approval) VALUES
  (1, 'CL',  'Casual Leave',       1, 12, 1),
  (2, 'SL',  'Sick Leave',         1, 10, 1),
  (3, 'EL',  'Earned Leave',       1, 15, 1),
  (4, 'LWP', 'Leave Without Pay',  0, 30, 1);

INSERT INTO leave_balances (employee_id, leave_type_id, leave_year, allocated_days, used_days)
SELECT e.employee_id, lt.leave_type_id, 2026, lt.annual_quota,
  CASE
    WHEN lt.leave_code = 'CL' THEN (e.employee_id % 3)
    WHEN lt.leave_code = 'SL' THEN (e.employee_id % 2)
    ELSE 0
  END
FROM employees e
CROSS JOIN leave_types lt;

-- ----------------------------------------------------------------------------
-- 7. SAMPLE LEAVE REQUESTS (Approved Paid, Approved Unpaid, Pending, Rejected)
-- ----------------------------------------------------------------------------
INSERT INTO leaves (employee_id, leave_type_id, start_date, end_date, total_days, is_paid, reason, status, reviewed_by_user_id, reviewed_at, review_comment) VALUES
  (4,  1, '2026-09-10', '2026-09-11', 2.00, 1, 'Family function in Jaipur', 'APPROVED', 2, '2026-09-05 10:15:00', 'Approved by HR'),
  (8,  2, '2026-09-22', '2026-09-23', 2.00, 1, 'Seasonal fever recovery', 'APPROVED', 2, '2026-09-22 09:30:00', 'Get well soon'),
  (11, 4, '2026-09-14', '2026-09-16', 3.00, 0, 'Extended personal travel (unpaid)', 'APPROVED', 2, '2026-09-09 14:20:00', 'LWP approved'),
  (9,  3, '2026-10-05', '2026-10-07', 3.00, 1, 'Annual vacation trip', 'APPROVED', 2, '2026-09-28 11:00:00', 'Approved'),
  (14, 4, '2026-10-12', '2026-10-13', 2.00, 0, 'Relocation logistics (unpaid)', 'APPROVED', 2, '2026-10-08 16:40:00', 'LWP approved'),
  (19, 2, '2026-10-20', '2026-10-21', 2.00, 1, 'Dental procedure and rest', 'APPROVED', 2, '2026-10-19 17:10:00', 'Approved'),
  (21, 1, '2026-10-27', '2026-10-28', 2.00, 1, 'Diwali travel extension', 'REJECTED', 2, '2026-10-24 12:00:00', 'Sprint release freeze'),
  (11, 1, '2026-11-09', '2026-11-10', 2.00, 1, 'Sister wedding ceremony', 'APPROVED', 2, '2026-11-02 10:00:00', 'Congratulations!'),
  (22, 4, '2026-11-12', '2026-11-13', 2.00, 0, 'Personal emergency travel (LWP)', 'APPROVED', 2, '2026-11-11 15:20:00', 'Approved as LWP'),
  (25, 2, '2026-11-18', '2026-11-19', 2.00, 1, 'Migraine and medical checkup', 'APPROVED', 2, '2026-11-18 09:10:00', 'Approved'),
  (4,  1, '2026-12-03', '2026-12-04', 2.00, 1, 'Year-end personal errands', 'PENDING', NULL, NULL, NULL),
  (8,  3, '2026-12-14', '2026-12-18', 5.00, 1, 'December holiday family trip', 'PENDING', NULL, NULL, NULL),
  (12, 1, '2026-12-07', '2026-12-08', 2.00, 1, 'Design conference travel', 'PENDING', NULL, NULL, NULL),
  (17, 2, '2026-11-26', '2026-11-27', 2.00, 1, 'Viral flu recovery', 'PENDING', NULL, NULL, NULL),
  (28, 4, '2026-12-21', '2026-12-22', 2.00, 0, 'Extra year-end leave', 'PENDING', NULL, NULL, NULL);

-- ----------------------------------------------------------------------------
-- 8. SALARY STRUCTURES FOR ALL 32 EMPLOYEES
-- ----------------------------------------------------------------------------
INSERT INTO salary_structures (
  employee_id, effective_from, basic_salary, hra_percent,
  transport_allowance, medical_allowance, special_allowance, overtime_hourly_rate,
  is_active, created_by_user_id
) VALUES
  (1,  '2026-01-01', 120000.00, 40.00, 5000.00, 3500.00, 22000.00, 950.00, 1, 3),
  (2,  '2026-01-01',  75000.00, 40.00, 3500.00, 2500.00, 12000.00, 650.00, 1, 3),
  (3,  '2026-01-01',  82000.00, 40.00, 3500.00, 2500.00, 15000.00, 700.00, 1, 3),
  (4,  '2026-01-01',  98000.00, 40.00, 4000.00, 3000.00, 18000.00, 820.00, 1, 3),
  (5,  '2026-01-01', 115000.00, 40.00, 5000.00, 3500.00, 20000.00, 920.00, 1, 3),
  (6,  '2026-01-01',  88000.00, 40.00, 4000.00, 3000.00, 16000.00, 750.00, 1, 3),
  (7,  '2026-01-01',  95000.00, 40.00, 4000.00, 3000.00, 17500.00, 800.00, 1, 3),
  (8,  '2026-01-01',  72000.00, 40.00, 3200.00, 2500.00, 12500.00, 620.00, 1, 3),
  (9,  '2026-01-01',  76000.00, 40.00, 3200.00, 2500.00, 13000.00, 640.00, 1, 3),
  (10, '2026-01-01',  80000.00, 40.00, 3500.00, 2500.00, 14500.00, 680.00, 1, 3),
  (11, '2026-01-01',  52000.00, 40.00, 2500.00, 2000.00,  8500.00, 460.00, 1, 3),
  (12, '2026-01-01',  64000.00, 40.00, 3000.00, 2200.00, 10500.00, 550.00, 1, 3),
  (13, '2026-01-01',  74000.00, 40.00, 3200.00, 2500.00, 12000.00, 630.00, 1, 3),
  (14, '2026-01-01',  50000.00, 40.00, 2500.00, 2000.00,  8000.00, 440.00, 1, 3),
  (15, '2026-01-01',  78000.00, 40.00, 3500.00, 2500.00, 13500.00, 660.00, 1, 3),
  (16, '2026-01-01',  46000.00, 40.00, 2200.00, 1800.00,  7000.00, 400.00, 1, 3),
  (17, '2026-01-01',  54000.00, 40.00, 2500.00, 2000.00,  9000.00, 480.00, 1, 3),
  (18, '2026-01-01',  48000.00, 40.00, 2400.00, 1800.00,  7500.00, 420.00, 1, 3),
  (19, '2026-01-01',  53000.00, 40.00, 2500.00, 2000.00,  8800.00, 470.00, 1, 3),
  (20, '2026-01-01',  62000.00, 40.00, 3000.00, 2200.00, 10000.00, 530.00, 1, 3),
  (21, '2026-01-01',  36000.00, 35.00, 2000.00, 1500.00,  5500.00, 320.00, 1, 3),
  (22, '2026-01-01',  51000.00, 40.00, 2500.00, 2000.00,  8200.00, 450.00, 1, 3),
  (23, '2026-01-01',  35000.00, 35.00, 2000.00, 1500.00,  5000.00, 310.00, 1, 3),
  (24, '2026-01-01',  38000.00, 35.00, 2000.00, 1500.00,  6000.00, 340.00, 1, 3),
  (25, '2026-01-01',  49000.00, 40.00, 2400.00, 1800.00,  7800.00, 430.00, 1, 3),
  (26, '2026-01-01',  47000.00, 40.00, 2200.00, 1800.00,  7200.00, 410.00, 1, 3),
  (27, '2026-01-01',  37000.00, 35.00, 2000.00, 1500.00,  5800.00, 330.00, 1, 3),
  (28, '2026-01-01',  34000.00, 35.00, 1800.00, 1500.00,  4800.00, 300.00, 1, 3),
  (29, '2026-01-01',  70000.00, 40.00, 3000.00, 2500.00, 11500.00, 600.00, 1, 3),
  (30, '2026-01-01',  33000.00, 35.00, 1800.00, 1500.00,  4500.00, 290.00, 1, 3),
  (31, '2026-06-01',  32000.00, 35.00, 1800.00, 1500.00,  4200.00, 280.00, 1, 3),
  (32, '2026-08-03',  34000.00, 35.00, 1800.00, 1500.00,  5000.00, 300.00, 1, 3);

-- ----------------------------------------------------------------------------
-- 9. CONFIGURABLE PAYROLL RULES & PROGRESSIVE TAX SLABS
-- ----------------------------------------------------------------------------
INSERT INTO payroll_rules (
  rule_code, rule_name, rule_type, calculation_mode, rate_value,
  threshold_amount, is_mandatory, is_active, description
) VALUES
  ('PERF_ALLOW', 'Performance Variable Allowance', 'EARNING', 'PERCENT_OF_BASIC', 5.0000, 0.00, 0, 1, 'Configurable monthly performance bonus as % of Basic Salary'),
  ('PF_EMP',     'Employee Provident Fund (PF)',     'DEDUCTION', 'PERCENT_OF_BASIC', 12.0000, 0.00, 1, 1, 'Configurable retirement contribution computed on Basic Salary'),
  ('PROF_TAX',   'Professional Tax',                 'DEDUCTION', 'FIXED', 200.0000, 15000.00, 1, 1, 'Fixed monthly deduction when gross exceeds threshold'),
  ('MED_INS',    'Group Health Insurance',           'DEDUCTION', 'FIXED', 1200.0000, 0.00, 1, 1, 'Company group medical insurance employee share'),
  ('TDS_TAX',    'Income Tax (Progressive Slab)',    'DEDUCTION', 'PROGRESSIVE_TAX_SLAB', 0.0000, 0.00, 1, 1, 'Dynamic progressive income tax evaluated from tax_slabs table');

INSERT INTO tax_slabs (slab_name, min_annual_income, max_annual_income, tax_rate_percent, fixed_surcharge, is_active) VALUES
  ('Exempt Bracket',      0.00,       400000.00,  0.00,    0.00, 1),
  ('Lower Bracket (5%)',  400000.01,  800000.00,  5.00,    0.00, 1),
  ('Mid Bracket (10%)',   800000.01,  1200000.00, 10.00, 20000.00, 1),
  ('Upper Bracket (15%)', 1200000.01, 2000000.00, 15.00, 60000.00, 1),
  ('Top Bracket (20%)',   2000000.01, NULL,       20.00, 180000.00, 1);

-- ----------------------------------------------------------------------------
-- 10. ATTENDANCE SEED (Sep 2026, Oct 2026, Nov 2026 via MySQL 8.0 Recursive CTE)
-- ----------------------------------------------------------------------------
INSERT INTO attendance (
  employee_id, attendance_date, check_in_time, check_out_time,
  work_hours, overtime_hours, status, remarks, marked_by_user_id
)
WITH RECURSIVE cal AS (
  SELECT DATE('2026-09-01') AS dt
  UNION ALL
  SELECT DATE_ADD(dt, INTERVAL 1 DAY)
  FROM cal
  WHERE dt < '2026-11-27'
)
SELECT
  e.employee_id,
  c.dt,
  CASE
    WHEN MOD(e.employee_id + DAYOFMONTH(c.dt), 19) = 0 THEN NULL
    WHEN MOD(e.employee_id + DAYOFMONTH(c.dt), 11) = 0 THEN TIME('09:42:00')
    ELSE TIME('09:05:00')
  END AS check_in_time,
  CASE
    WHEN MOD(e.employee_id + DAYOFMONTH(c.dt), 19) = 0 THEN NULL
    WHEN MOD(e.employee_id + DAYOFMONTH(c.dt), 13) = 0 THEN TIME('13:30:00')
    WHEN MOD(e.employee_id + DAYOFMONTH(c.dt), 5) = 0  THEN TIME('19:35:00')
    ELSE TIME('18:10:00')
  END AS check_out_time,
  CASE
    WHEN MOD(e.employee_id + DAYOFMONTH(c.dt), 19) = 0 THEN 0.00
    WHEN MOD(e.employee_id + DAYOFMONTH(c.dt), 13) = 0 THEN 4.42
    WHEN MOD(e.employee_id + DAYOFMONTH(c.dt), 5) = 0  THEN 10.50
    WHEN MOD(e.employee_id + DAYOFMONTH(c.dt), 11) = 0 THEN 8.47
    ELSE 9.08
  END AS work_hours,
  CASE
    WHEN MOD(e.employee_id + DAYOFMONTH(c.dt), 19) = 0 THEN 0.00
    WHEN MOD(e.employee_id + DAYOFMONTH(c.dt), 5) = 0  THEN 2.50
    ELSE 0.00
  END AS overtime_hours,
  CASE
    WHEN MOD(e.employee_id + DAYOFMONTH(c.dt), 19) = 0 THEN 'ABSENT'
    WHEN MOD(e.employee_id + DAYOFMONTH(c.dt), 13) = 0 THEN 'HALF_DAY'
    WHEN MOD(e.employee_id + DAYOFMONTH(c.dt), 11) = 0 THEN 'LATE'
    WHEN MOD(e.employee_id + DAYOFMONTH(c.dt), 7) = 0  THEN 'WORK_FROM_HOME'
    ELSE 'PRESENT'
  END AS status,
  CASE
    WHEN MOD(e.employee_id + DAYOFMONTH(c.dt), 19) = 0 THEN 'Unplanned absence'
    WHEN MOD(e.employee_id + DAYOFMONTH(c.dt), 7) = 0  THEN 'Remote work day'
    ELSE 'Regular shift'
  END AS remarks,
  2
FROM cal c
CROSS JOIN employees e
WHERE DAYOFWEEK(c.dt) NOT IN (1, 7)
  AND c.dt >= e.hire_date;
