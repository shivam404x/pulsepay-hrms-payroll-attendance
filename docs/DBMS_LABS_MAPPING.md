# DBMS Labs 1–4 Implementation Mapping

| Lab | Concept | Where Implemented |
| :--- | :--- | :--- |
| **Lab 1** | ER Diagram & Cardinalities | [ER_DIAGRAM.md](ER_DIAGRAM.md) |
| **Lab 1** | 1NF / 2NF / 3NF Normalization & Schema | [RELATIONAL_SCHEMA.md](RELATIONAL_SCHEMA.md), [01_schema.sql](../database/01_schema.sql) |
| **Lab 1** | PK, FK, Unique, Check Constraints | [01_schema.sql](../database/01_schema.sql) (`uq_payroll_emp_period`, `uq_attendance_emp_date`, `chk_*`) |
| **Lab 2** | DDL, DML (32 Employees + 3 Months Logs) | [01_schema.sql](../database/01_schema.sql), [02_seed.sql](../database/02_seed.sql) |
| **Lab 2** | Views, Multi-table Joins, Subqueries | [03_views_and_queries.sql](../database/03_views_and_queries.sql) (`vw_employee_directory`, `vw_department_payroll_summary`, etc.) |
| **Lab 3** | ACID Transactions (`COMMIT` / `ROLLBACK`) | [04_procedures_triggers.sql](../database/04_procedures_triggers.sql) (`sp_process_employee_payroll`, `sp_approve_or_reject_leave`), [db.js](../backend/src/config/db.js) |
| **Lab 3** | Stored Functions & Procedures | [04_procedures_triggers.sql](../database/04_procedures_triggers.sql) (`fn_count_working_days`, `fn_calculate_progressive_tax`, `sp_*`) |
| **Lab 3** | Triggers & Audit Trail | `trg_attendance_before_insert/update`, `trg_leave_before_insert`, `trg_payroll_after_insert/update` |
| **Lab 3** | RBAC & JWT + bcrypt + Row Isolation | [auth.js](../backend/src/middleware/auth.js), [05_rbac_and_optimization.sql](../database/05_rbac_and_optimization.sql) |
| **Lab 4** | Composite Indexes & `EXPLAIN` Plans | [01_schema.sql](../database/01_schema.sql), [05_rbac_and_optimization.sql](../database/05_rbac_and_optimization.sql), `GET /api/reports/explain` |
| **Lab 4** | CTEs & Window Functions (`RANK`, `DENSE_RANK`, `LAG`, `OVER`) | [reports.controller.js](../backend/src/controllers/reports.controller.js), [ReportsPage.jsx](../frontend/src/pages/ReportsPage.jsx) |
