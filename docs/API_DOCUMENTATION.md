# REST API Documentation — PulsePay HRMS

Base URL: `http://localhost:5000/api`

All protected endpoints require header:
`Authorization: Bearer <JWT_TOKEN>`

Standard Response Envelope:
```json
{
  "success": true,
  "message": "Success",
  "data": {},
  "meta": { "page": 1, "limit": 10, "total": 32, "totalPages": 4 }
}
```

---

## 1. Authentication (`/auth`)
- `POST /auth/login` — Body: `{ identifier, password }`. Returns `{ token, user }`.
- `GET /auth/me` — Returns authenticated user & linked employee profile.
- `POST /auth/change-password` — Body: `{ currentPassword, newPassword }`.

## 2. Dashboard (`/dashboard`)
- `GET /dashboard/overview` — Role-scoped live metrics (`ORGANIZATION` for Admin/HR/Finance, `EMPLOYEE` self-summary for Employee).

## 3. Employees (`/employees`)
- `GET /employees?q=&departmentId=&status=&page=1&limit=10` — `EMPLOYEE` sees only own record.
- `GET /employees/:id` — `EMPLOYEE` receives `403 Forbidden` if `:id != token.employeeId`.
- `POST /employees` — Roles: `ADMIN, HR_MANAGER`.
- `PUT /employees/:id` — Roles: `ADMIN, HR_MANAGER`.
- `DELETE /employees/:id` — Roles: `ADMIN`. Soft-terminates if payroll history exists.

## 4. Departments (`/departments`) & Designations (`/designations`)
- `GET /departments`, `POST /departments`, `PUT /departments/:id`, `DELETE /departments/:id`
- `GET /designations`, `POST /designations`, `PUT /designations/:id`, `DELETE /designations/:id`

## 5. Attendance (`/attendance`)
- `GET /attendance?year=2026&month=11&status=&page=1&limit=12`
- `GET /attendance/summary?year=2026&month=11`
- `POST /attendance/check-in` — Self check-in (or HR/Admin).
- `POST /attendance/check-out` — Self check-out; DB trigger computes `work_hours` & `overtime_hours`.
- `POST /attendance/mark` — Roles: `ADMIN, HR_MANAGER`.
- `POST /attendance/bulk-mark` — Roles: `ADMIN, HR_MANAGER`.

## 6. Leaves (`/leaves`)
- `GET /leaves?status=&page=1&limit=10`
- `GET /leaves/types`
- `GET /leaves/balances?year=2026&employeeId=`
- `POST /leaves` — Submit leave request.
- `PATCH /leaves/:id/review` — Roles: `ADMIN, HR_MANAGER`. Calls `sp_approve_or_reject_leave` ACID transaction.
- `PATCH /leaves/:id/cancel` — Cancel own pending leave.

## 7. Salary Structures (`/salary-structures`)
- `GET /salary-structures?includeHistory=false` — Scoped to self for `EMPLOYEE`.
- `POST /salary-structures` — Roles: `ADMIN, FINANCE_MANAGER`. Atomically archives previous structure and activates new version.

## 8. Payroll & Payslips (`/payroll`)
- `GET /payroll?year=2026&month=11&departmentId=&status=&page=1&limit=12`
- `GET /payroll/:id/payslip` — Itemized earnings & deductions; `EMPLOYEE` blocked (`403`) on other employees' payslips.
- `POST /payroll/process-single` — Roles: `ADMIN, FINANCE_MANAGER`. Calls `sp_process_employee_payroll`. Rejects duplicate `(employeeId, year, month)`.
- `POST /payroll/process-batch` — Roles: `ADMIN, FINANCE_MANAGER`. Calls `sp_process_department_payroll`.
- `PATCH /payroll/:id/pay` — Roles: `ADMIN, FINANCE_MANAGER`. Calls `sp_mark_payroll_paid`.
- `POST /payroll/batch-pay` — Roles: `ADMIN, FINANCE_MANAGER`.

## 9. Finance & Configurable Rules (`/finance`)
- `GET /finance/summary`
- `GET / POST /finance/rules`, `PUT / DELETE /finance/rules/:id`
- `GET / POST /finance/tax-slabs`, `PUT / DELETE /finance/tax-slabs/:id`

## 10. Reports & Lab 4 Optimization (`/reports`)
- `GET /reports/monthly-payroll` — CTE + `LAG()` MoM variance.
- `GET /reports/department-expenditure?year=2026&month=10` — CTE + `RANK()`, `DENSE_RANK()`, `SUM() OVER ()`.
- `GET /reports/attendance?year=2026&month=11`
- `GET /reports/explain` — Live MySQL `EXPLAIN` plans for indexed queries.

## 11. Users, RBAC & Audit Logs (`/users`)
- `GET /users`, `GET /users/roles`, `POST /users`, `PUT /users/:id` — Roles: `ADMIN`.
- `GET /users/audit-logs` — Roles: `ADMIN, FINANCE_MANAGER`.
