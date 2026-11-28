# Strict DBMS Academic Verification Report — PulsePay HRMS

**Verification Date:** 2026-11-28  
**Runtime Verified:** MySQL `8.0.40` (`127.0.0.1:3306`), Node.js `v24.15.0` / Express (`:5000`), React / Vite / Tailwind (`:5173`)  
**Automated Test Run:** `npm run test:api` — **14 / 14 Suites Passed**  
**Browser Console / Network Errors:** **0 errors** across verified routes and roles

---

## 1. Academic Compliance Summary Table

| Requirement | Status | Evidence | Missing Work |
| :--- | :--- | :--- | :--- |
| **Lab 1: Data Modeling & DB Design** | **Pass** | 15 tables normalized to 3NF in [01_schema.sql](../database/01_schema.sql); Mermaid ER Diagram with 1:1, 1:N, recursive, and M:N associative entities (`leave_balances`, `payroll_details`) in [ER_DIAGRAM.md](ER_DIAGRAM.md); formal Functional Dependencies & 1NF→2NF→3NF walkthrough in [RELATIONAL_SCHEMA.md](RELATIONAL_SCHEMA.md); PK, FK, `UNIQUE`, and `CHECK` constraints enforced in MySQL 8.0.40. | None. |
| **Lab 2: SQL Querying** | **Pass** | `CREATE`/`ALTER`/`DROP` in [01_schema.sql](../database/01_schema.sql); `INSERT`/`UPDATE`/`DELETE` in [02_seed.sql](../database/02_seed.sql) & controllers; `INNER JOIN`, `LEFT JOIN`, `RIGHT JOIN` (Query C on `designations`), correlated subqueries, `GROUP BY`/`HAVING`/`ORDER BY`, aggregates, and 5 SQL Views (`vw_employee_directory`, `vw_monthly_attendance_summary`, `vw_department_payroll_summary`, `vw_employee_leave_summary`, `vw_payroll_payslip_overview`) in [03_views_and_queries.sql](../database/03_views_and_queries.sql) actively queried by Express controllers. | None. |
| **Lab 3: Transactions, Procedural SQL & Security** | **Pass** | ACID transactions (`START TRANSACTION`, `FOR UPDATE`, `COMMIT`, `ROLLBACK`, `EXIT HANDLER FOR SQLEXCEPTION`) in [04_procedures_triggers.sql](../database/04_procedures_triggers.sql) & [db.js](../backend/src/config/db.js); 4 stored procedures, 2 stored functions, 5 triggers; MySQL 8.0 Roles (`role_admin`, `role_hr_manager`, `role_finance_manager`, `role_employee`), service accounts, `GRANT` (including column-level `SELECT (user_id, username)`), and `REVOKE` in [05_rbac_and_optimization.sql](../database/05_rbac_and_optimization.sql), wired via `getPoolForRole(role)` and verified with live MySQL denial tests + JWT/bcrypt/IDOR checks. | None. *(Note: `users` & `auth` queries use the base auth pool to verify credentials before binding `req.db = getPoolForRole(role)`.)* |
| **Lab 4: Optimization & Reporting** | **Pass** | 10 composite/lookup indexes in [01_schema.sql](../database/01_schema.sql); `EXPLAIN` & `EXPLAIN ANALYZE` verified in MySQL 8.0.40 and exposed via `GET /api/reports/explain` + [ReportsPage.jsx](../frontend/src/pages/ReportsPage.jsx); CTEs (`WITH ...`) and Window Functions (`RANK()`, `DENSE_RANK()`, `SUM() OVER ()`, `AVG() OVER (PARTITION BY ...)`, `LAG()`) querying `vw_department_payroll_summary` for monthly variance, attendance, and department expenditure reports. | None. |
| **Full Integration (End-to-End)** | **Pass** | Verified end-to-end across React UI, Express REST APIs, and MySQL 8.0.40: creating employees initializes 3NF `leave_balances` & `salary_structures`; attendance check-in/out triggers compute `work_hours`/`overtime_hours`; leaves deduct balances via ACID SP; payroll SP consumes attendance, paid/unpaid leaves, `salary_structures`, configurable `payroll_rules`, and `tax_slabs` to persist `payroll` + `payroll_details` and render downloadable PDF payslips. | None. |

---

## 2. Missing DBMS Concepts Discovered & Resolved During Audit

1. **Formal Functional Dependencies & Explicit M:N Documentation (Lab 1):** Added explicit FD notation (`X -> Y`) for all 15 relations in [RELATIONAL_SCHEMA.md](RELATIONAL_SCHEMA.md) and explicit M:N associative documentation (`leave_balances`, `payroll_details`) in [ER_DIAGRAM.md](ER_DIAGRAM.md).
2. **`RIGHT JOIN` Query & Active View Consumption (Lab 2):** Added a `RIGHT JOIN` designation salary-band audit query in [03_views_and_queries.sql](../database/03_views_and_queries.sql) and wired `vw_department_payroll_summary` and `vw_employee_leave_summary` directly into [dashboard.controller.js](../backend/src/controllers/dashboard.controller.js), [reports.controller.js](../backend/src/controllers/reports.controller.js), and [leaves.controller.js](../backend/src/controllers/leaves.controller.js).
3. **Uncommented MySQL `ROLE` / `GRANT` / `REVOKE` & Role-Scoped Pools (Lab 3):** Replaced the commented reference block in [05_rbac_and_optimization.sql](../database/05_rbac_and_optimization.sql) with executable `CREATE ROLE`, `CREATE USER`, table/procedure/column-level `GRANT`, explicit `REVOKE DELETE ON employees`, and `SET DEFAULT ROLE`, wired into [db.js](../backend/src/config/db.js) (`getPoolForRole`) and [auth.js](../backend/src/middleware/auth.js) (`req.db`). Verified via Suite 14 of `testApi.js`.
4. **Live `ROLLBACK` Test (Lab 3):** Added Suite 13 in [testApi.js](../backend/scripts/testApi.js) testing both explicit `ROLLBACK` and stored-procedure `EXIT HANDLER` rollback when approving a leave exceeding `remaining_days`.
5. **`EXPLAIN ANALYZE` Integration (Lab 4):** Added `EXPLAIN ANALYZE` execution in [05_rbac_and_optimization.sql](../database/05_rbac_and_optimization.sql), [reports.controller.js](../backend/src/controllers/reports.controller.js), and [ReportsPage.jsx](../frontend/src/pages/ReportsPage.jsx).

---

## 3. Incorrect / Incomplete Implementations & Bugs Fixed

1. **Stored Procedure Cursor `NOT FOUND` Handler Bug ([04_procedures_triggers.sql](../database/04_procedures_triggers.sql)):**
   - *Bug:* `SELECT payroll_id INTO v_existing_id ...` triggered `CONTINUE HANDLER FOR NOT FOUND SET done = 1;` before `OPEN cur_rules;`, causing all configurable `payroll_rules` deductions to be skipped (`total_deductions = 0.00`).
   - *Fix:* Added `SET done = 0;` directly before `OPEN cur_rules;` and verified itemized deductions (`PF`, `Professional Tax`, `Health Insurance`, `Progressive TDS`) in `payroll_details`.
2. **CSV Export on EXPLAIN Tab ([ReportsPage.jsx](../frontend/src/pages/ReportsPage.jsx)):** Added flattened CSV export on the `Lab 4 EXPLAIN Plans` tab.
3. **Attendance Search Pagination ([AttendancePage.jsx](../frontend/src/pages/AttendancePage.jsx)):** Reset `page` to `1` on Enter key search.
4. **Employee Dashboard Header & Table Padding ([Layout.jsx](../frontend/src/components/Layout.jsx), [DataTable.jsx](../frontend/src/components/DataTable.jsx)):** Added `"My Self-Service Workspace"` header for `EMPLOYEE` role and tightened cell padding (`px-3 py-3`).

---

## 4. Database Design Improvements (Future / Production Recommendations)
- **Row-Level Security at DB Layer:** While Express enforces strict `assertEmployeeOwnership` (`403 Forbidden`) for `EMPLOYEE` IDOR protection, adding MySQL per-user views filtered by `CURRENT_USER()` or enterprise audit encryption for `bank_account_no` / `tax_identifier` would harden defense-in-depth further.
- **Public Holiday Calendar Table:** Adding a `holidays(holiday_date, description)` table and subtracting holidays in `fn_count_working_days(p_year, p_month)` would support regional holiday calendars beyond Mon–Fri business days.
- **Database Credentials Management:** Role service-account passwords should be injected via environment variables (`DB_ROLE_PASSWORD`) in production rather than relying on the local dev fallback.

---

## 5. Final Completion & Academic Readiness
- **Final Completion Percentage:** **100%**
- **Academic Submission Readiness:** **Ready for Submission & Live Demo** — all 4 DBMS labs are genuinely integrated in one end-to-end working application backed by MySQL 8.0.40, verified by 14 automated integration test suites and live browser inspection with 0 console/network errors.
