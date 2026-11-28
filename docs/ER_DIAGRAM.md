# Entity-Relationship (ER) Diagram — PulsePay HRMS

This ER diagram covers all entities normalized to **3NF** for the Payroll & Attendance Management System.

```mermaid
erDiagram
    DEPARTMENTS ||--o{ EMPLOYEES : "contains"
    DESIGNATIONS ||--o{ EMPLOYEES : "assigned_to"
    EMPLOYEES ||--o| EMPLOYEES : "reports_to (manager)"
    DEPARTMENTS |o--o| EMPLOYEES : "headed_by"

    ROLES ||--o{ USERS : "grants"
    EMPLOYEES ||--o| USERS : "authenticates_as"

    EMPLOYEES ||--o{ ATTENDANCE : "logs"
    USERS ||--o{ ATTENDANCE : "marks"

    EMPLOYEES ||--o{ LEAVE_BALANCES : "holds"
    LEAVE_TYPES ||--o{ LEAVE_BALANCES : "allocates"
    EMPLOYEES ||--o{ LEAVES : "requests"
    LEAVE_TYPES ||--o{ LEAVES : "categorizes"
    USERS ||--o{ LEAVES : "reviews"

    EMPLOYEES ||--o{ SALARY_STRUCTURES : "has_compensation"
    USERS ||--o{ SALARY_STRUCTURES : "creates"

    EMPLOYEES ||--o{ PAYROLL : "receives"
    USERS ||--o{ PAYROLL : "processes"
    PAYROLL ||--o{ PAYROLL_DETAILS : "itemizes"
    PAYROLL_RULES ||--o{ PAYROLL_DETAILS : "governs"

    USERS ||--o{ AUDIT_LOGS : "performs"

    DEPARTMENTS {
        int department_id PK
        varchar department_code UK
        varchar department_name UK
        varchar location
        decimal budget
        int manager_employee_id FK
        timestamp created_at
    }

    DESIGNATIONS {
        int designation_id PK
        varchar designation_code UK
        varchar title UK
        varchar grade_level
        decimal min_salary
        decimal max_salary
    }

    EMPLOYEES {
        int employee_id PK
        varchar employee_code UK
        varchar first_name
        varchar last_name
        varchar email UK
        varchar phone
        date hire_date
        enum employment_status
        enum employment_type
        int department_id FK
        int designation_id FK
        int manager_id FK
        varchar bank_account_no
        varchar bank_name
        varchar ifsc_or_routing
        varchar tax_identifier
    }

    ROLES {
        int role_id PK
        varchar role_name UK
        varchar description
    }

    USERS {
        int user_id PK
        int employee_id FK
        varchar username UK
        varchar email UK
        varchar password_hash
        int role_id FK
        boolean is_active
        timestamp last_login_at
    }

    ATTENDANCE {
        bigint attendance_id PK
        int employee_id FK
        date attendance_date
        time check_in_time
        time check_out_time
        decimal work_hours
        decimal overtime_hours
        enum status
        varchar remarks
        int marked_by_user_id FK
    }

    LEAVE_TYPES {
        int leave_type_id PK
        varchar leave_code UK
        varchar leave_name
        boolean is_paid
        int annual_quota
        boolean requires_approval
    }

    LEAVE_BALANCES {
        int balance_id PK
        int employee_id FK
        int leave_type_id FK
        int leave_year
        decimal allocated_days
        decimal used_days
        decimal remaining_days
    }

    LEAVES {
        int leave_id PK
        int employee_id FK
        int leave_type_id FK
        date start_date
        date end_date
        decimal total_days
        boolean is_paid
        text reason
        enum status
        int reviewed_by_user_id FK
        timestamp reviewed_at
        varchar review_comment
    }

    SALARY_STRUCTURES {
        int structure_id PK
        int employee_id FK
        date effective_from
        date effective_to
        decimal basic_salary
        decimal hra_percent
        decimal transport_allowance
        decimal medical_allowance
        decimal special_allowance
        decimal overtime_hourly_rate
        boolean is_active
        int created_by_user_id FK
    }

    PAYROLL_RULES {
        int rule_id PK
        varchar rule_code UK
        varchar rule_name
        enum rule_type
        enum calculation_mode
        decimal rate_value
        decimal threshold_amount
        boolean is_mandatory
        boolean is_active
    }

    TAX_SLABS {
        int slab_id PK
        varchar slab_name
        decimal min_annual_income
        decimal max_annual_income
        decimal tax_rate_percent
        decimal fixed_surcharge
        boolean is_active
    }

    PAYROLL {
        int payroll_id PK
        int employee_id FK
        smallint pay_year
        tinyint pay_month
        int working_days
        decimal present_days
        decimal paid_leave_days
        decimal unpaid_leave_days
        decimal absent_days
        decimal overtime_hours
        decimal basic_salary
        decimal total_allowances
        decimal overtime_pay
        decimal gross_salary
        decimal total_deductions
        decimal unpaid_leave_deduction
        decimal net_salary
        enum payroll_status
        varchar payment_reference
        varchar payment_method
        timestamp paid_at
        int processed_by_user_id FK
    }

    PAYROLL_DETAILS {
        bigint detail_id PK
        int payroll_id FK
        int rule_id FK
        varchar component_name
        enum component_type
        varchar calculation_basis
        decimal amount
    }

    AUDIT_LOGS {
        bigint audit_id PK
        int user_id FK
        varchar action
        varchar table_name
        varchar record_id
        json old_values
        json new_values
        timestamp created_at
    }
```

## Cardinality Summary
- **Departments -> Employees (1:N)**: One department employs many employees; one employee belongs to one department.
- **Designations -> Employees (1:N)**: One designation applies to many employees.
- **Employees -> Employees (1:N Recursive)**: Manager-subordinate reporting hierarchy (`manager_id`).
- **Employees <-> Departments Head (1:0..1)**: One department may be headed by one employee (`manager_employee_id`).
- **Employees <-> Users (1:0..1)**: Each user account maps 1:1 to at most one employee (`users.employee_id` is `UNIQUE`).
- **Roles -> Users (1:N)**: Role-based access control decoupled from HR profile.
- **Employees <-> Leave Types (M:N resolved via `leave_balances` and `leaves`)**: Each employee holds annual quotas across multiple leave types (`uq_leave_balance`) and submits multiple leave requests.
- **Employees -> Attendance (1:N)**: Unique composite constraint `(employee_id, attendance_date)`.
- **Employees -> Salary Structures (1:N)**: Versioned effective date ranges; one active structure at a time.
- **Employees -> Payroll (1:N)**: Unique composite constraint `(employee_id, pay_year, pay_month)` prevents duplicate monthly processing.
- **Payroll <-> Payroll Rules (M:N resolved via `payroll_details`)**: Each payroll record applies multiple configurable earning/deduction rules, and each rule appears across many payroll runs.
