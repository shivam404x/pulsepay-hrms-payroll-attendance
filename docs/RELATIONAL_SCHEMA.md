# Relational Schema, Functional Dependencies & 3NF Normalization (DBMS Lab 1)

## 1. Functional Dependencies (FDs)

Each relation below lists its non-trivial Functional Dependencies:

1. **departments**:
   - `department_id -> {department_code, department_name, location, budget, manager_employee_id, created_at, updated_at}`
   - Candidate keys: `{department_id}`, `{department_code}`, `{department_name}`
2. **designations**:
   - `designation_id -> {designation_code, title, grade_level, min_salary, max_salary, created_at, updated_at}`
   - Candidate keys: `{designation_id}`, `{designation_code}`, `{title}`
3. **employees**:
   - `employee_id -> {employee_code, first_name, last_name, email, phone, hire_date, employment_status, employment_type, department_id, designation_id, manager_id, bank_account_no, bank_name, ifsc_or_routing, tax_identifier}`
   - Candidate keys: `{employee_id}`, `{employee_code}`, `{email}`
   - Note: `department_name`, `designation_title`, and `grade_level` are **not** stored in `employees`, eliminating transitive dependencies (`employee_id -> department_id -> department_name`).
4. **roles**:
   - `role_id -> {role_name, description}`
5. **users**:
   - `user_id -> {employee_id, username, email, password_hash, role_id, is_active, last_login_at}`
   - Candidate keys: `{user_id}`, `{username}`, `{email}`, `{employee_id}` (1:0..1 mapping to `employees`)
6. **attendance**:
   - `attendance_id -> {employee_id, attendance_date, check_in_time, check_out_time, work_hours, overtime_hours, status, remarks, marked_by_user_id}`
   - `{employee_id, attendance_date} -> {attendance_id, check_in_time, check_out_time, work_hours, overtime_hours, status}`
   - `{check_in_time, check_out_time} -> {work_hours, overtime_hours}` (enforced deterministically via `BEFORE INSERT/UPDATE` triggers)
7. **leave_types**:
   - `leave_type_id -> {leave_code, leave_name, is_paid, annual_quota, requires_approval}`
8. **leave_balances** *(resolves M:N between `employees` and `leave_types` per year)*:
   - `balance_id -> {employee_id, leave_type_id, leave_year, allocated_days, used_days, remaining_days}`
   - `{employee_id, leave_type_id, leave_year} -> {allocated_days, used_days, remaining_days}`
9. **leaves**:
   - `leave_id -> {employee_id, leave_type_id, start_date, end_date, total_days, is_paid, reason, status, reviewed_by_user_id, reviewed_at, review_comment}`
   - `{start_date, end_date} -> total_days` (computed via trigger)
10. **salary_structures**:
    - `structure_id -> {employee_id, effective_from, effective_to, basic_salary, hra_percent, transport_allowance, medical_allowance, special_allowance, overtime_hourly_rate, is_active, created_by_user_id}`
11. **payroll_rules**:
    - `rule_id -> {rule_code, rule_name, rule_type, calculation_mode, rate_value, threshold_amount, is_mandatory, is_active, description}`
12. **tax_slabs**:
    - `slab_id -> {slab_name, min_annual_income, max_annual_income, tax_rate_percent, fixed_surcharge, is_active}`
13. **payroll**:
    - `payroll_id -> {employee_id, pay_year, pay_month, working_days, present_days, paid_leave_days, unpaid_leave_days, absent_days, overtime_hours, basic_salary, total_allowances, overtime_pay, gross_salary, total_deductions, unpaid_leave_deduction, net_salary, payroll_status, payment_reference, payment_method, paid_at, processed_by_user_id}`
    - `{employee_id, pay_year, pay_month} -> payroll_id` (unique composite business key preventing duplicate monthly payroll)
14. **payroll_details** *(resolves M:N between `payroll` and `payroll_rules`)*:
    - `detail_id -> {payroll_id, rule_id, component_name, component_type, calculation_basis, amount}`
15. **audit_logs**:
    - `audit_id -> {user_id, action, table_name, record_id, old_values, new_values, ip_address, created_at}`

---

## 2. Normalization Walkthrough (1NF → 2NF → 3NF)

### First Normal Form (1NF)
- Every attribute holds atomic scalar values; no repeating groups exist.
- Earnings and deductions per payroll are stored as atomic line-item rows in `payroll_details` instead of repeating columns (`deduction1, deduction2...`) or delimited strings.

### Second Normal Form (2NF)
- All tables use single-attribute surrogate primary keys (`*_id`), and every composite business key (`(employee_id, attendance_date)`, `(employee_id, leave_type_id, leave_year)`, `(employee_id, pay_year, pay_month)`) determines all non-key attributes as a whole — zero partial dependencies exist.

### Third Normal Form (3NF)
- Every non-key attribute depends *only* on the primary key (no transitive dependencies):
  - Department attributes (`department_name`, `location`, `budget`) are factored into `departments`.
  - Designation attributes (`title`, `grade_level`, `min_salary`, `max_salary`) are factored into `designations`.
  - Role metadata (`role_name`, `description`) is factored into `roles`.
  - Leave policy attributes (`is_paid`, `annual_quota`) are factored into `leave_types`.
  - Statutory/rule definitions (`calculation_mode`, `rate_value`) are factored into `payroll_rules` and `tax_slabs`.

---

## 3. Relational Schema Notation

- `departments(<u>department_id</u>, department_code, department_name, location, budget, manager_employee_id*, created_at, updated_at)`
- `designations(<u>designation_id</u>, designation_code, title, grade_level, min_salary, max_salary, created_at, updated_at)`
- `employees(<u>employee_id</u>, employee_code, first_name, last_name, email, phone, hire_date, employment_status, employment_type, department_id*, designation_id*, manager_id*, bank_account_no, bank_name, ifsc_or_routing, tax_identifier, created_at, updated_at)`
- `roles(<u>role_id</u>, role_name, description, created_at)`
- `users(<u>user_id</u>, employee_id*, username, email, password_hash, role_id*, is_active, last_login_at, created_at, updated_at)`
- `attendance(<u>attendance_id</u>, employee_id*, attendance_date, check_in_time, check_out_time, work_hours, overtime_hours, status, remarks, marked_by_user_id*, created_at, updated_at)`
- `leave_types(<u>leave_type_id</u>, leave_code, leave_name, is_paid, annual_quota, requires_approval, created_at)`
- `leave_balances(<u>balance_id</u>, employee_id*, leave_type_id*, leave_year, allocated_days, used_days, remaining_days, updated_at)`
- `leaves(<u>leave_id</u>, employee_id*, leave_type_id*, start_date, end_date, total_days, is_paid, reason, status, applied_at, reviewed_by_user_id*, reviewed_at, review_comment)`
- `salary_structures(<u>structure_id</u>, employee_id*, effective_from, effective_to, basic_salary, hra_percent, transport_allowance, medical_allowance, special_allowance, overtime_hourly_rate, is_active, created_by_user_id*, created_at)`
- `payroll_rules(<u>rule_id</u>, rule_code, rule_name, rule_type, calculation_mode, rate_value, threshold_amount, is_mandatory, is_active, description, updated_at)`
- `tax_slabs(<u>slab_id</u>, slab_name, min_annual_income, max_annual_income, tax_rate_percent, fixed_surcharge, is_active, updated_at)`
- `payroll(<u>payroll_id</u>, employee_id*, pay_year, pay_month, working_days, present_days, paid_leave_days, unpaid_leave_days, absent_days, overtime_hours, basic_salary, total_allowances, overtime_pay, gross_salary, total_deductions, unpaid_leave_deduction, net_salary, payroll_status, payment_reference, payment_method, paid_at, processed_by_user_id*, created_at, updated_at)`
- `payroll_details(<u>detail_id</u>, payroll_id*, rule_id*, component_name, component_type, calculation_basis, amount)`
- `audit_logs(<u>audit_id</u>, user_id*, action, table_name, record_id, old_values, new_values, ip_address, created_at)`
