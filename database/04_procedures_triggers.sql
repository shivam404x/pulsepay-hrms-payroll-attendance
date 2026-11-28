-- ============================================================================
-- PulsePay HRMS - Payroll & Attendance Management System
-- File: 04_procedures_triggers.sql
-- DBMS Lab 3: Stored Functions, Triggers, ACID Transactions & Procedures
-- ============================================================================

USE payroll_attendance_db;

DELIMITER $$

-- ----------------------------------------------------------------------------
-- FUNCTION 1: Calculate Working Days (Mon-Fri) in a given Month
-- ----------------------------------------------------------------------------
DROP FUNCTION IF EXISTS fn_count_working_days$$
CREATE FUNCTION fn_count_working_days(p_year INT, p_month INT)
RETURNS INT
DETERMINISTIC
BEGIN
  DECLARE v_cur DATE;
  DECLARE v_end DATE;
  DECLARE v_count INT DEFAULT 0;

  SET v_cur = STR_TO_DATE(CONCAT(p_year, '-', LPAD(p_month, 2, '0'), '-01'), '%Y-%m-%d');
  SET v_end = LAST_DAY(v_cur);

  WHILE v_cur <= v_end DO
    IF DAYOFWEEK(v_cur) NOT IN (1, 7) THEN
      SET v_count = v_count + 1;
    END IF;
    SET v_cur = DATE_ADD(v_cur, INTERVAL 1 DAY);
  END WHILE;

  RETURN v_count;
END$$

-- ----------------------------------------------------------------------------
-- FUNCTION 2: Calculate Progressive Monthly Tax from Configurable tax_slabs
-- ----------------------------------------------------------------------------
DROP FUNCTION IF EXISTS fn_calculate_progressive_tax$$
CREATE FUNCTION fn_calculate_progressive_tax(p_monthly_gross DECIMAL(12,2))
RETURNS DECIMAL(12,2)
READS SQL DATA
BEGIN
  DECLARE v_annual_gross DECIMAL(14,2);
  DECLARE v_min_inc DECIMAL(14,2) DEFAULT 0.00;
  DECLARE v_rate DECIMAL(5,2) DEFAULT 0.00;
  DECLARE v_surcharge DECIMAL(12,2) DEFAULT 0.00;
  DECLARE v_annual_tax DECIMAL(14,2) DEFAULT 0.00;

  SET v_annual_gross = COALESCE(p_monthly_gross, 0) * 12;

  SELECT min_annual_income, tax_rate_percent, fixed_surcharge
  INTO v_min_inc, v_rate, v_surcharge
  FROM tax_slabs
  WHERE is_active = 1
    AND v_annual_gross >= min_annual_income
    AND (max_annual_income IS NULL OR v_annual_gross <= max_annual_income)
  ORDER BY min_annual_income DESC
  LIMIT 1;

  SET v_annual_tax = COALESCE(v_surcharge, 0) + GREATEST(0, (v_annual_gross - COALESCE(v_min_inc, 0))) * (COALESCE(v_rate, 0) / 100);
  RETURN ROUND(v_annual_tax / 12, 2);
END$$

-- ----------------------------------------------------------------------------
-- TRIGGER 1 & 2: Auto-compute work_hours and overtime_hours on attendance
-- ----------------------------------------------------------------------------
DROP TRIGGER IF EXISTS trg_attendance_before_insert$$
CREATE TRIGGER trg_attendance_before_insert
BEFORE INSERT ON attendance
FOR EACH ROW
BEGIN
  DECLARE v_mins INT DEFAULT 0;
  IF NEW.check_in_time IS NOT NULL AND NEW.check_out_time IS NOT NULL THEN
    IF NEW.check_out_time < NEW.check_in_time THEN
      SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Check-out time cannot be earlier than check-in time';
    END IF;
    SET v_mins = TIMESTAMPDIFF(MINUTE, NEW.check_in_time, NEW.check_out_time);
    SET NEW.work_hours = ROUND(v_mins / 60.0, 2);
    SET NEW.overtime_hours = IF(NEW.work_hours > 8.00, ROUND(NEW.work_hours - 8.00, 2), 0.00);
  ELSEIF NEW.status IN ('ABSENT', 'ON_LEAVE', 'HOLIDAY') THEN
    SET NEW.work_hours = 0.00;
    SET NEW.overtime_hours = 0.00;
  END IF;
END$$

DROP TRIGGER IF EXISTS trg_attendance_before_update$$
CREATE TRIGGER trg_attendance_before_update
BEFORE UPDATE ON attendance
FOR EACH ROW
BEGIN
  DECLARE v_mins INT DEFAULT 0;
  IF NEW.check_in_time IS NOT NULL AND NEW.check_out_time IS NOT NULL THEN
    IF NEW.check_out_time < NEW.check_in_time THEN
      SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Check-out time cannot be earlier than check-in time';
    END IF;
    SET v_mins = TIMESTAMPDIFF(MINUTE, NEW.check_in_time, NEW.check_out_time);
    SET NEW.work_hours = ROUND(v_mins / 60.0, 2);
    SET NEW.overtime_hours = IF(NEW.work_hours > 8.00, ROUND(NEW.work_hours - 8.00, 2), 0.00);
  END IF;
END$$

-- ----------------------------------------------------------------------------
-- TRIGGER 3: Populate leave total_days and is_paid from leave_types
-- ----------------------------------------------------------------------------
DROP TRIGGER IF EXISTS trg_leave_before_insert$$
CREATE TRIGGER trg_leave_before_insert
BEFORE INSERT ON leaves
FOR EACH ROW
BEGIN
  DECLARE v_is_paid TINYINT(1) DEFAULT 1;
  IF NEW.end_date < NEW.start_date THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Leave end date cannot be before start date';
  END IF;
  SELECT is_paid INTO v_is_paid FROM leave_types WHERE leave_type_id = NEW.leave_type_id;
  SET NEW.is_paid = COALESCE(v_is_paid, 1);
  SET NEW.total_days = DATEDIFF(NEW.end_date, NEW.start_date) + 1;
END$$

-- ----------------------------------------------------------------------------
-- TRIGGER 4 & 5: Immutable Audit Trail on Payroll Inserts & Updates
-- ----------------------------------------------------------------------------
DROP TRIGGER IF EXISTS trg_payroll_after_insert$$
CREATE TRIGGER trg_payroll_after_insert
AFTER INSERT ON payroll
FOR EACH ROW
BEGIN
  INSERT INTO audit_logs (user_id, action, table_name, record_id, new_values)
  VALUES (
    NEW.processed_by_user_id,
    'PAYROLL_PROCESSED',
    'payroll',
    CAST(NEW.payroll_id AS CHAR),
    JSON_OBJECT(
      'employee_id', NEW.employee_id,
      'pay_year', NEW.pay_year,
      'pay_month', NEW.pay_month,
      'gross_salary', NEW.gross_salary,
      'net_salary', NEW.net_salary,
      'status', NEW.payroll_status
    )
  );
END$$

DROP TRIGGER IF EXISTS trg_payroll_after_update$$
CREATE TRIGGER trg_payroll_after_update
AFTER UPDATE ON payroll
FOR EACH ROW
BEGIN
  INSERT INTO audit_logs (user_id, action, table_name, record_id, old_values, new_values)
  VALUES (
    NEW.processed_by_user_id,
    CONCAT('PAYROLL_STATUS_', NEW.payroll_status),
    'payroll',
    CAST(NEW.payroll_id AS CHAR),
    JSON_OBJECT('status', OLD.payroll_status, 'net_salary', OLD.net_salary),
    JSON_OBJECT('status', NEW.payroll_status, 'net_salary', NEW.net_salary, 'payment_reference', NEW.payment_reference)
  );
END$$

-- ----------------------------------------------------------------------------
-- STORED PROCEDURE 1: Atomic Leave Approval / Rejection (ACID Transaction)
-- ----------------------------------------------------------------------------
DROP PROCEDURE IF EXISTS sp_approve_or_reject_leave$$
CREATE PROCEDURE sp_approve_or_reject_leave(
  IN p_leave_id INT,
  IN p_reviewer_user_id INT,
  IN p_decision VARCHAR(20),
  IN p_comment VARCHAR(255)
)
BEGIN
  DECLARE v_emp_id INT;
  DECLARE v_type_id INT;
  DECLARE v_days DECIMAL(5,2);
  DECLARE v_status VARCHAR(20);
  DECLARE v_start_year INT;
  DECLARE v_remaining DECIMAL(5,2);

  DECLARE EXIT HANDLER FOR SQLEXCEPTION
  BEGIN
    ROLLBACK;
    RESIGNAL;
  END;

  START TRANSACTION;

  SELECT employee_id, leave_type_id, total_days, status, YEAR(start_date)
  INTO v_emp_id, v_type_id, v_days, v_status, v_start_year
  FROM leaves
  WHERE leave_id = p_leave_id
  FOR UPDATE;

  IF v_emp_id IS NULL THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Leave request not found';
  END IF;

  IF v_status != 'PENDING' THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Only PENDING leave requests can be reviewed';
  END IF;

  IF p_decision = 'APPROVED' THEN
    SELECT remaining_days INTO v_remaining
    FROM leave_balances
    WHERE employee_id = v_emp_id AND leave_type_id = v_type_id AND leave_year = v_start_year
    FOR UPDATE;

    IF v_remaining IS NULL OR v_remaining < v_days THEN
      SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Insufficient leave balance for approval';
    END IF;

    UPDATE leave_balances
    SET used_days = used_days + v_days
    WHERE employee_id = v_emp_id AND leave_type_id = v_type_id AND leave_year = v_start_year;

    UPDATE leaves
    SET status = 'APPROVED',
        reviewed_by_user_id = p_reviewer_user_id,
        reviewed_at = CURRENT_TIMESTAMP,
        review_comment = p_comment
    WHERE leave_id = p_leave_id;

  ELSEIF p_decision = 'REJECTED' THEN
    UPDATE leaves
    SET status = 'REJECTED',
        reviewed_by_user_id = p_reviewer_user_id,
        reviewed_at = CURRENT_TIMESTAMP,
        review_comment = p_comment
    WHERE leave_id = p_leave_id;
  ELSE
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Invalid decision; must be APPROVED or REJECTED';
  END IF;

  INSERT INTO audit_logs (user_id, action, table_name, record_id, new_values)
  VALUES (
    p_reviewer_user_id,
    CONCAT('LEAVE_', p_decision),
    'leaves',
    CAST(p_leave_id AS CHAR),
    JSON_OBJECT('employee_id', v_emp_id, 'days', v_days, 'decision', p_decision, 'comment', p_comment)
  );

  COMMIT;
END$$

-- ----------------------------------------------------------------------------
-- STORED PROCEDURE 2: Transactional Single-Employee Payroll Calculation
-- Prevents duplicate processing per (employee_id, pay_year, pay_month)
-- ----------------------------------------------------------------------------
DROP PROCEDURE IF EXISTS sp_process_employee_payroll$$
CREATE PROCEDURE sp_process_employee_payroll(
  IN p_employee_id INT,
  IN p_year INT,
  IN p_month INT,
  IN p_processed_by INT,
  OUT p_payroll_id INT
)
BEGIN
  DECLARE v_existing_id INT DEFAULT NULL;
  DECLARE v_month_start DATE;
  DECLARE v_month_end DATE;
  DECLARE v_working_days INT;

  DECLARE v_basic DECIMAL(12,2) DEFAULT 0.00;
  DECLARE v_hra_pct DECIMAL(5,2) DEFAULT 0.00;
  DECLARE v_hra DECIMAL(12,2) DEFAULT 0.00;
  DECLARE v_transport DECIMAL(10,2) DEFAULT 0.00;
  DECLARE v_medical DECIMAL(10,2) DEFAULT 0.00;
  DECLARE v_special DECIMAL(10,2) DEFAULT 0.00;
  DECLARE v_ot_rate DECIMAL(10,2) DEFAULT 0.00;

  DECLARE v_present_days DECIMAL(5,2) DEFAULT 0.00;
  DECLARE v_absent_days DECIMAL(5,2) DEFAULT 0.00;
  DECLARE v_ot_hours DECIMAL(6,2) DEFAULT 0.00;
  DECLARE v_paid_leave_days DECIMAL(5,2) DEFAULT 0.00;
  DECLARE v_unpaid_leave_days DECIMAL(5,2) DEFAULT 0.00;

  DECLARE v_allowances DECIMAL(12,2) DEFAULT 0.00;
  DECLARE v_ot_pay DECIMAL(12,2) DEFAULT 0.00;
  DECLARE v_rule_earnings DECIMAL(12,2) DEFAULT 0.00;
  DECLARE v_gross DECIMAL(12,2) DEFAULT 0.00;
  DECLARE v_rule_deductions DECIMAL(12,2) DEFAULT 0.00;
  DECLARE v_unpaid_deduction DECIMAL(12,2) DEFAULT 0.00;
  DECLARE v_net DECIMAL(12,2) DEFAULT 0.00;

  -- Cursor variables for configurable payroll_rules
  DECLARE done INT DEFAULT 0;
  DECLARE c_rule_id INT;
  DECLARE c_rule_name VARCHAR(100);
  DECLARE c_rule_type VARCHAR(20);
  DECLARE c_calc_mode VARCHAR(30);
  DECLARE c_rate DECIMAL(10,4);
  DECLARE c_threshold DECIMAL(12,2);
  DECLARE v_comp_amt DECIMAL(12,2);

  DECLARE cur_rules CURSOR FOR
    SELECT rule_id, rule_name, rule_type, calculation_mode, rate_value, threshold_amount
    FROM payroll_rules
    WHERE is_active = 1
    ORDER BY FIELD(rule_type, 'EARNING', 'DEDUCTION'), rule_id;

  DECLARE CONTINUE HANDLER FOR NOT FOUND SET done = 1;

  DECLARE EXIT HANDLER FOR SQLEXCEPTION
  BEGIN
    ROLLBACK;
    RESIGNAL;
  END;

  START TRANSACTION;

  -- 1. Check duplicate processing
  SELECT payroll_id INTO v_existing_id
  FROM payroll
  WHERE employee_id = p_employee_id
    AND pay_year = p_year
    AND pay_month = p_month
    AND payroll_status != 'CANCELLED'
  LIMIT 1;

  IF v_existing_id IS NOT NULL THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Payroll already processed for this employee and month';
  END IF;

  -- Remove any prior CANCELLED record for clean re-run
  DELETE FROM payroll
  WHERE employee_id = p_employee_id AND pay_year = p_year AND pay_month = p_month AND payroll_status = 'CANCELLED';

  SET v_month_start = STR_TO_DATE(CONCAT(p_year, '-', LPAD(p_month, 2, '0'), '-01'), '%Y-%m-%d');
  SET v_month_end = LAST_DAY(v_month_start);
  SET v_working_days = fn_count_working_days(p_year, p_month);

  -- 2. Fetch active salary structure
  SELECT basic_salary, hra_percent, transport_allowance, medical_allowance, special_allowance, overtime_hourly_rate
  INTO v_basic, v_hra_pct, v_transport, v_medical, v_special, v_ot_rate
  FROM salary_structures
  WHERE employee_id = p_employee_id
    AND is_active = 1
    AND effective_from <= v_month_end
    AND (effective_to IS NULL OR effective_to >= v_month_start)
  ORDER BY effective_from DESC
  LIMIT 1;

  IF v_basic IS NULL OR v_basic <= 0 THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'No active salary structure found for employee';
  END IF;

  -- 3. Aggregate attendance for period
  SELECT
    COALESCE(SUM(CASE WHEN status IN ('PRESENT', 'LATE', 'WORK_FROM_HOME') THEN 1.00 WHEN status = 'HALF_DAY' THEN 0.50 ELSE 0.00 END), 0.00),
    COALESCE(SUM(CASE WHEN status = 'ABSENT' THEN 1.00 ELSE 0.00 END), 0.00),
    COALESCE(SUM(overtime_hours), 0.00)
  INTO v_present_days, v_absent_days, v_ot_hours
  FROM attendance
  WHERE employee_id = p_employee_id
    AND attendance_date BETWEEN v_month_start AND v_month_end;

  -- 4. Aggregate approved leaves overlapping the month (Paid vs Unpaid)
  SELECT
    COALESCE(SUM(CASE WHEN is_paid = 1 THEN DATEDIFF(LEAST(end_date, v_month_end), GREATEST(start_date, v_month_start)) + 1 ELSE 0 END), 0.00),
    COALESCE(SUM(CASE WHEN is_paid = 0 THEN DATEDIFF(LEAST(end_date, v_month_end), GREATEST(start_date, v_month_start)) + 1 ELSE 0 END), 0.00)
  INTO v_paid_leave_days, v_unpaid_leave_days
  FROM leaves
  WHERE employee_id = p_employee_id
    AND status = 'APPROVED'
    AND start_date <= v_month_end
    AND end_date >= v_month_start;

  -- 5. Compute Base Earnings
  SET v_hra = ROUND(v_basic * (v_hra_pct / 100), 2);
  SET v_allowances = ROUND(v_hra + v_transport + v_medical + v_special, 2);
  SET v_ot_pay = ROUND(v_ot_hours * v_ot_rate, 2);

  -- Evaluate configurable EARNING rules first
  SELECT COALESCE(SUM(
    CASE
      WHEN calculation_mode = 'PERCENT_OF_BASIC' THEN ROUND(v_basic * (rate_value / 100), 2)
      WHEN calculation_mode = 'FIXED' THEN IF((v_basic + v_allowances + v_ot_pay) >= threshold_amount, rate_value, 0.00)
      ELSE 0.00
    END
  ), 0.00)
  INTO v_rule_earnings
  FROM payroll_rules
  WHERE is_active = 1 AND rule_type = 'EARNING';

  SET v_allowances = ROUND(v_allowances + v_rule_earnings, 2);
  SET v_gross = ROUND(v_basic + v_allowances + v_ot_pay, 2);

  -- 6. Compute Unpaid Leave & Absence Deduction
  SET v_unpaid_deduction = ROUND(
    (v_gross / GREATEST(v_working_days, 1)) * (v_unpaid_leave_days + v_absent_days),
    2
  );

  -- 7. Insert master payroll row first (totals updated after detail lines)
  INSERT INTO payroll (
    employee_id, pay_year, pay_month, working_days,
    present_days, paid_leave_days, unpaid_leave_days, absent_days, overtime_hours,
    basic_salary, total_allowances, overtime_pay, gross_salary,
    total_deductions, unpaid_leave_deduction, net_salary,
    payroll_status, processed_by_user_id
  ) VALUES (
    p_employee_id, p_year, p_month, v_working_days,
    v_present_days, v_paid_leave_days, v_unpaid_leave_days, v_absent_days, v_ot_hours,
    v_basic, v_allowances, v_ot_pay, v_gross,
    0.00, v_unpaid_deduction, v_gross,
    'PROCESSED', p_processed_by
  );

  SET p_payroll_id = LAST_INSERT_ID();

  -- 8. Insert fixed structure earning line items
  INSERT INTO payroll_details (payroll_id, rule_id, component_name, component_type, calculation_basis, amount) VALUES
    (p_payroll_id, NULL, 'Basic Salary', 'EARNING', 'Base monthly salary', v_basic),
    (p_payroll_id, NULL, 'House Rent Allowance (HRA)', 'EARNING', CONCAT(v_hra_pct, '% of Basic'), v_hra),
    (p_payroll_id, NULL, 'Transport Allowance', 'EARNING', 'Fixed structure allowance', v_transport),
    (p_payroll_id, NULL, 'Medical Allowance', 'EARNING', 'Fixed structure allowance', v_medical),
    (p_payroll_id, NULL, 'Special Allowance', 'EARNING', 'Fixed structure allowance', v_special);

  IF v_ot_pay > 0 THEN
    INSERT INTO payroll_details (payroll_id, rule_id, component_name, component_type, calculation_basis, amount)
    VALUES (p_payroll_id, NULL, 'Overtime Pay', 'EARNING', CONCAT(v_ot_hours, ' hrs @ ', v_ot_rate, '/hr'), v_ot_pay);
  END IF;

  -- 9. Iterate configurable payroll_rules (both EARNING and DEDUCTION)
  -- Reset done=0 because earlier SELECT INTO (e.g. duplicate check) triggers NOT FOUND
  SET done = 0;
  OPEN cur_rules;
  rules_loop: LOOP
    FETCH cur_rules INTO c_rule_id, c_rule_name, c_rule_type, c_calc_mode, c_rate, c_threshold;
    IF done = 1 THEN
      LEAVE rules_loop;
    END IF;

    SET v_comp_amt = 0.00;
    IF c_calc_mode = 'PERCENT_OF_BASIC' THEN
      SET v_comp_amt = ROUND(v_basic * (c_rate / 100), 2);
    ELSEIF c_calc_mode = 'PERCENT_OF_GROSS' THEN
      SET v_comp_amt = ROUND(v_gross * (c_rate / 100), 2);
    ELSEIF c_calc_mode = 'FIXED' THEN
      IF v_gross >= c_threshold THEN
        SET v_comp_amt = ROUND(c_rate, 2);
      END IF;
    ELSEIF c_calc_mode = 'PROGRESSIVE_TAX_SLAB' THEN
      SET v_comp_amt = fn_calculate_progressive_tax(v_gross);
    END IF;

    IF v_comp_amt > 0 THEN
      INSERT INTO payroll_details (payroll_id, rule_id, component_name, component_type, calculation_basis, amount)
      VALUES (p_payroll_id, c_rule_id, c_rule_name, c_rule_type, c_calc_mode, v_comp_amt);

      IF c_rule_type = 'DEDUCTION' THEN
        SET v_rule_deductions = v_rule_deductions + v_comp_amt;
      END IF;
    END IF;
  END LOOP;
  CLOSE cur_rules;

  IF v_unpaid_deduction > 0 THEN
    INSERT INTO payroll_details (payroll_id, rule_id, component_name, component_type, calculation_basis, amount)
    VALUES (
      p_payroll_id, NULL, 'Unpaid Leave & Absence Deduction', 'DEDUCTION',
      CONCAT(v_unpaid_leave_days + v_absent_days, ' unpaid/absent day(s)'),
      v_unpaid_deduction
    );
  END IF;

  SET v_net = GREATEST(0.00, ROUND(v_gross - v_rule_deductions - v_unpaid_deduction, 2));

  UPDATE payroll
  SET total_deductions = ROUND(v_rule_deductions, 2),
      net_salary = v_net
  WHERE payroll_id = p_payroll_id;

  COMMIT;
END$$

-- ----------------------------------------------------------------------------
-- STORED PROCEDURE 3: Batch Department / Company Payroll Run (ACID)
-- ----------------------------------------------------------------------------
DROP PROCEDURE IF EXISTS sp_process_department_payroll$$
CREATE PROCEDURE sp_process_department_payroll(
  IN p_department_id INT,
  IN p_year INT,
  IN p_month INT,
  IN p_processed_by INT
)
BEGIN
  DECLARE done INT DEFAULT 0;
  DECLARE v_emp_id INT;
  DECLARE v_out_pid INT;
  DECLARE v_processed_count INT DEFAULT 0;

  DECLARE cur_emps CURSOR FOR
    SELECT e.employee_id
    FROM employees e
    WHERE e.employment_status != 'TERMINATED'
      AND (p_department_id IS NULL OR e.department_id = p_department_id)
      AND NOT EXISTS (
        SELECT 1 FROM payroll p
        WHERE p.employee_id = e.employee_id
          AND p.pay_year = p_year
          AND p.pay_month = p_month
          AND p.payroll_status != 'CANCELLED'
      )
      AND EXISTS (
        SELECT 1 FROM salary_structures ss
        WHERE ss.employee_id = e.employee_id AND ss.is_active = 1
      );

  DECLARE CONTINUE HANDLER FOR NOT FOUND SET done = 1;

  OPEN cur_emps;
  emp_loop: LOOP
    FETCH cur_emps INTO v_emp_id;
    IF done = 1 THEN
      LEAVE emp_loop;
    END IF;
    CALL sp_process_employee_payroll(v_emp_id, p_year, p_month, p_processed_by, v_out_pid);
    SET v_processed_count = v_processed_count + 1;
  END LOOP;
  CLOSE cur_emps;

  SELECT v_processed_count AS processed_employees, p_year AS pay_year, p_month AS pay_month;
END$$

-- ----------------------------------------------------------------------------
-- STORED PROCEDURE 4: Atomic Payroll Payment Settlement
-- ----------------------------------------------------------------------------
DROP PROCEDURE IF EXISTS sp_mark_payroll_paid$$
CREATE PROCEDURE sp_mark_payroll_paid(
  IN p_payroll_id INT,
  IN p_payment_ref VARCHAR(100),
  IN p_payment_method VARCHAR(30),
  IN p_actor_user_id INT
)
BEGIN
  DECLARE v_status VARCHAR(20);
  DECLARE EXIT HANDLER FOR SQLEXCEPTION
  BEGIN
    ROLLBACK;
    RESIGNAL;
  END;

  START TRANSACTION;

  SELECT payroll_status INTO v_status
  FROM payroll
  WHERE payroll_id = p_payroll_id
  FOR UPDATE;

  IF v_status IS NULL THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Payroll record not found';
  END IF;

  IF v_status != 'PROCESSED' THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Only PROCESSED payroll records can be marked as PAID';
  END IF;

  UPDATE payroll
  SET payroll_status = 'PAID',
      payment_reference = p_payment_ref,
      payment_method = p_payment_method,
      paid_at = CURRENT_TIMESTAMP,
      processed_by_user_id = p_actor_user_id
  WHERE payroll_id = p_payroll_id;

  COMMIT;
END$$

DELIMITER ;

-- ----------------------------------------------------------------------------
-- Seed Historical Payroll Runs (September 2026 PAID, October 2026 PAID/PROCESSED)
-- Leaves November 2026 unprocessed so live demo can run Automated Payroll!
-- ----------------------------------------------------------------------------
CALL sp_process_department_payroll(NULL, 2026, 9, 3);
UPDATE payroll
SET payroll_status = 'PAID',
    payment_method = 'NEFT',
    payment_reference = CONCAT('NEFT-202609-', LPAD(payroll_id, 5, '0')),
    paid_at = '2026-10-01 11:00:00'
WHERE pay_year = 2026 AND pay_month = 9;

CALL sp_process_department_payroll(NULL, 2026, 10, 3);
UPDATE payroll
SET payroll_status = 'PAID',
    payment_method = 'BANK_TRANSFER',
    payment_reference = CONCAT('TXN-202610-', LPAD(payroll_id, 5, '0')),
    paid_at = '2026-11-01 11:30:00'
WHERE pay_year = 2026 AND pay_month = 10 AND payroll_id % 4 != 0;
