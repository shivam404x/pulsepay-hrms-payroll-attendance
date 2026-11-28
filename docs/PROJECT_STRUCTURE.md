# Enterprise Payroll & Attendance Management System (PulsePay HRMS)

## Project Folder Structure

```text
payroll-attendance-system/
├── README.md
├── database/
│   ├── 01_schema.sql                 # Lab 1 & 2: DDL, 3NF tables, PK/FK, constraints, indexes
│   ├── 02_seed.sql                   # Realistic IT company seed data (32 employees, 3 months data)
│   ├── 03_views_and_queries.sql      # Lab 2: Views, Joins, Subqueries, Aggregations
│   ├── 04_procedures_triggers.sql    # Lab 3: Functions, Triggers, Transactional Stored Procedures
│   └── 05_rbac_and_optimization.sql  # Lab 3 & 4: RBAC grants, CTEs, Window Functions, EXPLAIN queries
├── docs/
│   ├── ER_DIAGRAM.md                 # Lab 1: Mermaid ER Diagram & Entity Definitions
│   ├── RELATIONAL_SCHEMA.md          # Lab 1: 1NF -> 2NF -> 3NF Normalization & Schema Spec
│   ├── API_DOCUMENTATION.md          # Complete REST API Reference & Auth Matrix
│   ├── DBMS_LABS_MAPPING.md          # Direct mapping of all 4 DBMS Labs to codebase
│   └── postman_collection.json       # Importable Postman v2.1 collection for all endpoints
├── backend/
│   ├── package.json
│   ├── .env.example
│   ├── src/
│   │   ├── app.js                    # Express app setup, security, CORS, routes, error handler
│   │   ├── server.js                 # Server entry & DB health check
│   │   ├── config/
│   │   │   ├── db.js                 # MySQL 8.0 connection pool & transaction helper
│   │   │   └── env.js                # Validated environment config
│   │   ├── middleware/
│   │   │   ├── auth.js               # JWT verification & RBAC / ownership enforcement
│   │   │   ├── errorHandler.js       # Centralized MySQL & app error handler
│   │   │   └── validate.js           # Request validation middleware
│   │   ├── utils/
│   │   │   ├── apiResponse.js        # Standard JSON envelope & pagination helpers
│   │   │   └── audit.js              # Audit log helper
│   │   ├── routes/
│   │   │   ├── index.js
│   │   │   ├── auth.routes.js
│   │   │   ├── dashboard.routes.js
│   │   │   ├── employees.routes.js
│   │   │   ├── departments.routes.js
│   │   │   ├── designations.routes.js
│   │   │   ├── attendance.routes.js
│   │   │   ├── leaves.routes.js
│   │   │   ├── salary.routes.js
│   │   │   ├── payroll.routes.js
│   │   │   ├── finance.routes.js
│   │   │   ├── reports.routes.js
│   │   │   └── users.routes.js
│   │   └── controllers/
│   │       ├── auth.controller.js
│   │       ├── dashboard.controller.js
│   │       ├── employees.controller.js
│   │       ├── departments.controller.js
│   │       ├── designations.controller.js
│   │       ├── attendance.controller.js
│   │       ├── leaves.controller.js
│   │       ├── salary.controller.js
│   │       ├── payroll.controller.js
│   │       ├── finance.controller.js
│   │       ├── reports.controller.js
│   │       └── users.controller.js
│   └── scripts/
│       ├── setupDb.js                # Runs 01..05 SQL scripts & hashes seeded passwords with bcrypt
│       └── testApi.js                # Comprehensive automated E2E API & RBAC verification suite
└── frontend/
    ├── package.json
    ├── index.html
    ├── vite.config.js
    ├── tailwind.config.js
    ├── postcss.config.js
    └── src/
        ├── main.jsx
        ├── App.jsx
        ├── index.css
        ├── context/
        │   ├── AuthContext.jsx
        │   ├── ThemeContext.jsx
        │   └── ToastContext.jsx
        ├── services/
        │   └── api.js
        ├── utils/
        │   ├── formatters.js
        │   └── payslipPdf.js         # Client-side itemized PDF payslip generator (jsPDF)
        ├── components/
        │   ├── Layout.jsx
        │   ├── Sidebar.jsx
        │   ├── Header.jsx
        │   ├── Modal.jsx
        │   ├── DataTable.jsx
        │   ├── StatCard.jsx
        │   ├── StatusBadge.jsx
        │   ├── PayslipModal.jsx
        │   └── ProtectedRoute.jsx
        └── pages/
            ├── LoginPage.jsx
            ├── DashboardPage.jsx
            ├── EmployeesPage.jsx
            ├── DepartmentsPage.jsx
            ├── DesignationsPage.jsx
            ├── AttendancePage.jsx
            ├── LeavesPage.jsx
            ├── SalaryStructuresPage.jsx
            ├── PayrollPage.jsx
            ├── PayslipsPage.jsx
            ├── FinancePage.jsx
            ├── ReportsPage.jsx
            └── UsersPage.jsx
```
