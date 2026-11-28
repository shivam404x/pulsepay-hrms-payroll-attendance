# PulsePay HRMS — Payroll & Attendance Management System

**Live Frontend Deployment:** https://frontend-psi-five-98.vercel.app

A full-stack, enterprise-grade **Payroll and Attendance Management System** for a mid-sized IT company, built with **React, Vite, Tailwind CSS, Recharts, Node.js, Express.js, and MySQL 8.0**. It integrates all four DBMS Lab modules into a single production-structured application.

---

## Key Features & DBMS Lab Integration

### Lab 1 — Database Design
- **3NF Normalized Schema** (`15` tables): `departments`, `designations`, `employees`, `roles`, `users`, `attendance`, `leave_types`, `leave_balances`, `leaves`, `salary_structures`, `payroll_rules`, `tax_slabs`, `payroll`, `payroll_details`, `audit_logs`.
- Referential integrity via foreign keys (`ON UPDATE CASCADE`, `ON DELETE RESTRICT/SET NULL/CASCADE`), unique composite constraints (`uq_attendance_emp_date`, `uq_payroll_emp_period`), and `CHECK` constraints.
- See [ER_DIAGRAM.md](docs/ER_DIAGRAM.md) and [RELATIONAL_SCHEMA.md](docs/RELATIONAL_SCHEMA.md).

### Lab 2 — SQL Implementation
- Complete DDL & DML scripts ([01_schema.sql](database/01_schema.sql), [02_seed.sql](database/02_seed.sql)) seeded with **32 IT company employees**, 6 departments, 10 designations, 3 months of attendance logs, leave balances, salary structures, and configurable statutory rules.
- Views, multi-table joins, correlated subqueries, and aggregations ([03_views_and_queries.sql](database/03_views_and_queries.sql)).

### Lab 3 — Transactions, Procedures, Triggers & Security
- **Stored Functions**: `fn_count_working_days`, `fn_calculate_progressive_tax`.
- **Triggers**: Auto-calculation of `work_hours` & `overtime_hours` (`trg_attendance_before_insert`, `trg_attendance_before_update`), leave day calculation (`trg_leave_before_insert`), and immutable payroll audit logging (`trg_payroll_after_insert`, `trg_payroll_after_update`).
- **ACID Stored Procedures**: `sp_process_employee_payroll`, `sp_process_department_payroll`, `sp_approve_or_reject_leave`, `sp_mark_payroll_paid` with `START TRANSACTION`, row-level `FOR UPDATE` locking, `COMMIT`, and `ROLLBACK` handlers.
- **Security & RBAC**: JWT authentication, `bcryptjs` password hashing, strict role permissions (`ADMIN`, `HR_MANAGER`, `FINANCE_MANAGER`, `EMPLOYEE`), and row-level ownership checks preventing IDOR across employees.

### Lab 4 — Optimization & Reporting
- Composite & covering indexes across high-frequency attendance, leave, and payroll predicates.
- **CTEs & Window Functions** (`RANK()`, `DENSE_RANK()`, `SUM() OVER ()`, `AVG() OVER (PARTITION BY ...)`, `LAG()`) powering live monthly variance, department expenditure, and attendance analytics.
- Built-in **`EXPLAIN` Query Plan Inspector** in the Reports & Lab 4 SQL page.

---

## Sample Login Credentials

All seeded accounts use password: **`Password@123`**

| Role | Username | Email | Access Scope |
| :--- | :--- | :--- | :--- |
| **Admin** | `admin` | `admin@pulsepay.io` | Full access across all 12 modules, users, RBAC & audit logs |
| **HR Manager** | `priya.hr` | `priya.nair@pulsepay.io` | Employees, Departments, Designations, Attendance, Leave Approvals, Reports |
| **Finance Manager** | `rohan.finance` | `rohan.kulkarni@pulsepay.io` | Salary Structures, Payroll Engine, Configurable Rules/Slabs, Disbursements, Reports |
| **Employee** | `ananya.sharma` | `ananya.sharma@pulsepay.io` | Own profile, attendance check-in/out, leave requests & balances, own payslips/PDF |

---

## Installation & Setup

### Prerequisites
- **Node.js 18+** (tested on v24.15.0)
- **MySQL 8.0+** running on `127.0.0.1:3306`

### 1. Configure Backend Environment
```bash
cd backend
cp .env.example .env            # Windows PowerShell: Copy-Item .env.example .env
# Edit .env and set DB_USER, DB_PASSWORD, and JWT_SECRET
```

### 2. Install Dependencies & Initialize MySQL Database from Scratch
```bash
# Backend dependencies + database schema, seed, views, procedures, triggers, RBAC roles & Lab 4 checks
cd backend
npm install
npm run db:setup

# Frontend dependencies & production build check
cd ../frontend
npm install
npm run build
```

### 3. Run the Application
Open two terminals:
```bash
# Terminal 1 — Backend API (http://localhost:5000)
cd backend
npm run dev

# Terminal 2 — Frontend UI (http://localhost:5173)
cd frontend
npm run dev
```

### 4. Run Automated API & DBMS Integration Tests
With the backend running:
```bash
cd backend
npm run test:api
```

### 5. Postman Collection
Import [docs/postman_collection.json](docs/postman_collection.json) into Postman and set `baseUrl = http://localhost:5000/api`.
