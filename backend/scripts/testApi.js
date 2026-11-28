const assert = require('assert');
const mysql = require('mysql2/promise');
const env = require('../src/config/env');

const BASE_URL = process.env.API_BASE_URL || 'http://127.0.0.1:5000/api';

async function request(method, path, token = null, body = null) {
  const res = await fetch(`${BASE_URL}${path}`, {
    method,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    ...(body ? { body: JSON.stringify(body) } : {}),
  });
  const json = await res.json().catch(() => ({}));
  return { status: res.status, body: json };
}

async function login(identifier, password = 'Password@123') {
  const res = await request('POST', '/auth/login', null, { identifier, password });
  assert.strictEqual(res.status, 200, `Login failed for ${identifier}: ${JSON.stringify(res.body)}`);
  return res.body.data;
}

async function main() {
  console.log('=== PulsePay HRMS Comprehensive Technical Audit ===');

  const health = await request('GET', '/health');
  assert.strictEqual(health.status, 200);
  console.log('[PASS] 1. Health endpoint');

  // 2. Authentication & SQL Injection defense
  const sqli = await request('POST', '/auth/login', null, { identifier: "' OR '1'='1", password: 'wrong' });
  assert.strictEqual(sqli.status, 401, 'SQLi login attempt must be rejected with 401');

  const admin = await login('admin');
  const hr = await login('priya.hr');
  const finance = await login('rohan.finance');
  const emp = await login('ananya.sharma'); // employee_id = 4
  console.log('[PASS] 2. JWT Login (4 roles) & SQLi rejection');

  // 3. Dashboard Analytics
  const adminDash = await request('GET', '/dashboard/overview', admin.token);
  assert.strictEqual(adminDash.status, 200);
  assert.ok(adminDash.body.data.kpis.activeEmployees >= 30);
  const empDash = await request('GET', '/dashboard/overview', emp.token);
  assert.strictEqual(empDash.status, 200);
  assert.strictEqual(empDash.body.data.scope, 'EMPLOYEE');
  console.log('[PASS] 3. Role-scoped Dashboard Analytics');

  // 4. Strict RBAC & Cross-Employee IDOR Protection
  assert.strictEqual((await request('GET', '/employees/1', emp.token)).status, 403);
  assert.strictEqual((await request('GET', `/employees/${emp.user.employeeId}`, emp.token)).status, 200);
  assert.strictEqual((await request('POST', '/payroll/process-single', hr.token, { employeeId: 4, year: 2026, month: 11 })).status, 403);
  assert.strictEqual((await request('PATCH', '/leaves/11/review', emp.token, { decision: 'APPROVED' })).status, 403);
  assert.strictEqual((await request('GET', '/users', hr.token)).status, 403);
  assert.strictEqual((await request('GET', '/finance/summary', hr.token)).status, 403);
  console.log('[PASS] 4. RBAC & Employee IDOR isolation verified');

  // 5. Departments & Designations CRUD
  const deptCreate = await request('POST', '/departments', hr.token, {
    departmentCode: 'QATEST',
    departmentName: 'QA Automation Test',
    location: 'Chennai',
    budget: 2500000,
  });
  assert.strictEqual(deptCreate.status, 201);
  const deptId = deptCreate.body.data.department_id;
  assert.strictEqual((await request('PUT', `/departments/${deptId}`, hr.token, { location: 'Bengaluru' })).status, 200);
  assert.strictEqual((await request('DELETE', `/departments/${deptId}`, admin.token)).status, 200);

  const desigCreate = await request('POST', '/designations', hr.token, {
    designationCode: 'QAT_ENG',
    title: 'QA Test Engineer',
    gradeLevel: 'L3',
    minSalary: 40000,
    maxSalary: 75000,
  });
  assert.strictEqual(desigCreate.status, 201);
  const desigId = desigCreate.body.data.designation_id;
  assert.strictEqual((await request('PUT', `/designations/${desigId}`, hr.token, { maxSalary: 80000 })).status, 200);
  assert.strictEqual((await request('DELETE', `/designations/${desigId}`, admin.token)).status, 200);
  console.log('[PASS] 5. Departments & Designations full CRUD');

  // 6. Employees CRUD (Create with atomic leave_balances + salary_structure -> Update -> Delete)
  const empCreate = await request('POST', '/employees', hr.token, {
    employeeCode: 'EMP999',
    firstName: 'Test',
    lastName: 'Engineer',
    email: 'test.engineer999@pulsepay.io',
    phone: '+91-99999-00999',
    hireDate: '2026-11-01',
    departmentId: 1,
    designationId: 4,
    bankAccountNo: 'HDFC99990001',
    bankName: 'HDFC Bank',
    ifscOrRouting: 'HDFC0000240',
    taxIdentifier: 'TESTP9999Z',
    basicSalary: 60000,
  });
  assert.strictEqual(empCreate.status, 201);
  const newEmpId = empCreate.body.data.employee_id;
  assert.strictEqual((await request('PUT', `/employees/${newEmpId}`, hr.token, { phone: '+91-99999-11111' })).status, 200);
  assert.strictEqual((await request('DELETE', `/employees/${newEmpId}`, admin.token)).status, 200);
  console.log('[PASS] 6. Employee full CRUD & cascade cleanup');

  // 7. Attendance Trigger & Self Check-In / Check-Out
  const attMark = await request('POST', '/attendance/mark', hr.token, {
    employeeId: 4,
    attendanceDate: '2026-11-28',
    checkInTime: '09:00:00',
    checkOutTime: '19:30:00',
    status: 'PRESENT',
    remarks: 'Audit shift',
  });
  assert.strictEqual(attMark.status, 201);
  assert.strictEqual(Number(attMark.body.data.work_hours), 10.5);
  assert.strictEqual(Number(attMark.body.data.overtime_hours), 2.5);

  const selfIn = await request('POST', '/attendance/check-in', emp.token, { attendanceDate: '2026-11-30', checkInTime: '09:10:00' });
  assert.strictEqual(selfIn.status, 200);
  const selfOut = await request('POST', '/attendance/check-out', emp.token, { attendanceDate: '2026-11-30', checkOutTime: '18:10:00' });
  assert.strictEqual(selfOut.status, 200);
  assert.strictEqual(Number(selfOut.body.data.work_hours), 9);
  console.log('[PASS] 7. Attendance triggers & self check-in/out');

  // 8. Leave Application + ACID Approval + Balance Deduction
  const balBefore = (await request('GET', '/leaves/balances?year=2026&employeeId=4', emp.token)).body.data.find((b) => b.leave_code === 'CL');
  const leaveApply = await request('POST', '/leaves', emp.token, {
    leaveTypeId: 1,
    startDate: '2026-12-28',
    endDate: '2026-12-29',
    reason: 'Audit verification leave',
  });
  assert.strictEqual(leaveApply.status, 201);
  const leaveId = leaveApply.body.data.leave_id;
  assert.strictEqual(Number(leaveApply.body.data.total_days), 2);

  const leaveApprove = await request('PATCH', `/leaves/${leaveId}/review`, hr.token, { decision: 'APPROVED', comment: 'Verified' });
  assert.strictEqual(leaveApprove.status, 200);
  const balAfter = (await request('GET', '/leaves/balances?year=2026&employeeId=4', emp.token)).body.data.find((b) => b.leave_code === 'CL');
  assert.strictEqual(Number(balAfter.remaining_days), Number(balBefore.remaining_days) - 2);
  console.log('[PASS] 8. Leave ACID transaction & balance deduction');

  // 9. Salary Structure Versioning
  const salRev = await request('POST', '/salary-structures', finance.token, {
    employeeId: 15,
    effectiveFrom: '2026-11-01',
    basicSalary: 80000,
    hraPercent: 40,
    transportAllowance: 3500,
    medicalAllowance: 2500,
    specialAllowance: 14000,
    overtimeHourlyRate: 700,
  });
  assert.strictEqual(salRev.status, 201);
  console.log('[PASS] 9. Salary structure transactional revision');

  // 10. Automated Payroll SP, Duplicate Guard, LWP Deduction & Payslip Isolation
  const procSingle = await request('POST', '/payroll/process-single', finance.token, { employeeId: 4, year: 2026, month: 11 });
  assert.strictEqual(procSingle.status, 201);
  const pid4 = procSingle.body.data.payroll_id;

  const dupProc = await request('POST', '/payroll/process-single', finance.token, { employeeId: 4, year: 2026, month: 11 });
  assert.ok(dupProc.status === 400 || dupProc.status === 409, 'Duplicate payroll MUST be rejected');

  // Batch process rest of Nov 2026
  const batchProc = await request('POST', '/payroll/process-batch', finance.token, { year: 2026, month: 11 });
  assert.strictEqual(batchProc.status, 201);
  assert.ok(batchProc.body.data.processed_employees >= 30);

  // Check employee 22 (has 2 approved LWP days in Nov 2026)
  const emp22Payroll = (await request('GET', '/payroll?year=2026&month=11&employeeId=22', finance.token)).body.data[0];
  assert.strictEqual(Number(emp22Payroll.unpaid_leave_days), 2);
  assert.ok(Number(emp22Payroll.total_deductions) > 0, 'Configurable rule deductions (PF/PT/Ins/TDS) must be > 0');
  assert.ok(Number(emp22Payroll.unpaid_leave_deduction) > 0, 'Unpaid leave deduction must be > 0');
  const expectedNet = Number((Number(emp22Payroll.gross_salary) - Number(emp22Payroll.total_deductions) - Number(emp22Payroll.unpaid_leave_deduction)).toFixed(2));
  assert.strictEqual(Number(emp22Payroll.net_salary), expectedNet);

  // Settle payment
  assert.strictEqual((await request('PATCH', `/payroll/${pid4}/pay`, finance.token, { paymentMethod: 'NEFT' })).status, 200);

  // Payslip isolation check
  const ownPayslip = await request('GET', `/payroll/${pid4}/payslip`, emp.token);
  assert.strictEqual(ownPayslip.status, 200);
  assert.strictEqual((await request('GET', '/payroll/1/payslip', emp.token)).status, 403);
  console.log('[PASS] 10. Automated Payroll SP, Duplicate Guard, LWP Deduction & Payslip Isolation');

  // 11. Configurable Rules & Tax Slabs CRUD
  const ruleRes = await request('POST', '/finance/rules', finance.token, {
    ruleCode: 'TEMP_AUDIT',
    ruleName: 'Audit Temp Rule',
    ruleType: 'DEDUCTION',
    calculationMode: 'FIXED',
    rateValue: 100,
    isActive: 0,
  });
  assert.strictEqual(ruleRes.status, 201);
  assert.strictEqual((await request('DELETE', `/finance/rules/${ruleRes.body.data.rule_id}`, finance.token)).status, 200);
  console.log('[PASS] 11. Configurable Finance Rules CRUD');

  // 12. Lab 4 CTE, Window Functions & EXPLAIN Plans + Audit Logs
  const expRep = await request('GET', '/reports/department-expenditure?year=2026&month=11', finance.token);
  assert.strictEqual(expRep.status, 200);
  assert.ok(expRep.body.data.departments.length >= 6);
  const momRep = await request('GET', '/reports/monthly-payroll', finance.token);
  assert.strictEqual(momRep.status, 200);
  assert.ok(momRep.body.data.length >= 3);
  const explainRes = await request('GET', '/reports/explain', admin.token);
  assert.strictEqual(explainRes.status, 200);
  assert.strictEqual(explainRes.body.data.length, 3);
  assert.ok(explainRes.body.data[0].analyzeTree && explainRes.body.data[0].analyzeTree.includes('actual time'), 'EXPLAIN ANALYZE output missing');
  const auditRes = await request('GET', '/users/audit-logs', admin.token);
  assert.strictEqual(auditRes.status, 200);
  assert.ok(auditRes.body.data.length > 0);
  console.log('[PASS] 12. Lab 4 CTE/Window/EXPLAIN ANALYZE & Audit Trail');

  // 13. ACID ROLLBACK Verification (Leave insufficient balance + explicit transaction rollback)
  const rootConn = await mysql.createConnection({
    host: env.db.host,
    port: env.db.port,
    user: env.db.user,
    password: env.db.password,
    database: env.db.database,
  });
  try {
    // Test explicit ROLLBACK restores department insert
    await rootConn.beginTransaction();
    await rootConn.query(
      "INSERT INTO departments (department_code, department_name, location, budget) VALUES ('RB_TEST', 'Rollback Test', 'Test', 1000)"
    );
    await rootConn.rollback();
    const [rbCheck] = await rootConn.query("SELECT * FROM departments WHERE department_code = 'RB_TEST'");
    assert.strictEqual(rbCheck.length, 0, 'ROLLBACK must undo uncommitted INSERT');

    // Test stored procedure rollback on insufficient balance
    const [[balCheck]] = await rootConn.query(
      'SELECT used_days, remaining_days FROM leave_balances WHERE employee_id = 4 AND leave_type_id = 2 AND leave_year = 2026'
    );
    // Insert a pending leave with 25 days (> remaining Sick Leave 10 days) to test SP rollback
    const [insLeave] = await rootConn.query(
      "INSERT INTO leaves (employee_id, leave_type_id, start_date, end_date, total_days, reason) VALUES (4, 2, '2026-12-01', '2026-12-25', 25, 'Rollback balance test')"
    );
    const excessiveLeaveId = insLeave.insertId;
    let spFailed = false;
    try {
      await rootConn.query('CALL sp_approve_or_reject_leave(?, 2, ?, ?)', [excessiveLeaveId, 'APPROVED', 'Should rollback']);
    } catch (e) {
      spFailed = true;
    }
    assert.ok(spFailed, 'SP must signal error and rollback when leave balance is insufficient');
    const [[afterSpLeave]] = await rootConn.query('SELECT status FROM leaves WHERE leave_id = ?', [excessiveLeaveId]);
    const [[afterSpBal]] = await rootConn.query(
      'SELECT used_days, remaining_days FROM leave_balances WHERE employee_id = 4 AND leave_type_id = 2 AND leave_year = 2026'
    );
    assert.strictEqual(afterSpLeave.status, 'PENDING', 'Leave status must remain PENDING after rollback');
    assert.strictEqual(Number(afterSpBal.used_days), Number(balCheck.used_days), 'Leave balance must remain unchanged after rollback');
    await rootConn.query('DELETE FROM leaves WHERE leave_id = ?', [excessiveLeaveId]);
  } finally {
    await rootConn.end();
  }
  console.log('[PASS] 13. ACID COMMIT & ROLLBACK verified against MySQL 8.0');

  // 14. Database-Level Role GRANT / REVOKE Enforcement
  const rolePassword = process.env.DB_ROLE_PASSWORD || 'PulsePayRole#2026';
  const hrConn = await mysql.createConnection({ host: env.db.host, port: env.db.port, user: 'pulsepay_hr', password: rolePassword, database: env.db.database });
  const finConn = await mysql.createConnection({ host: env.db.host, port: env.db.port, user: 'pulsepay_finance', password: rolePassword, database: env.db.database });
  const empConn = await mysql.createConnection({ host: env.db.host, port: env.db.port, user: 'pulsepay_emp', password: rolePassword, database: env.db.database });
  try {
    await assert.rejects(
      hrConn.query('DELETE FROM employees WHERE employee_id = 32'),
      /denied/i,
      'MySQL MUST deny DELETE on employees for role_hr_manager (REVOKE test)'
    );
    await assert.rejects(
      hrConn.query('CALL sp_process_employee_payroll(4, 2026, 12, 2, @p)'),
      /denied/i,
      'MySQL MUST deny EXECUTE sp_process_employee_payroll for role_hr_manager'
    );
    await assert.rejects(
      finConn.query('SELECT password_hash FROM users LIMIT 1'),
      /denied/i,
      'MySQL MUST deny SELECT password_hash on users for role_finance_manager'
    );
    await assert.rejects(
      empConn.query('UPDATE salary_structures SET basic_salary = 999999 WHERE employee_id = 4'),
      /denied/i,
      'MySQL MUST deny UPDATE on salary_structures for role_employee'
    );
  } finally {
    await hrConn.end();
    await finConn.end();
    await empConn.end();
  }
  console.log('[PASS] 14. MySQL GRANT / REVOKE Role Enforcement verified');

  console.log('=== ALL 14 TECHNICAL & ACADEMIC AUDIT SUITES PASSED ===');
}

main().catch((err) => {
  console.error('[AUDIT FAILED]', err);
  process.exit(1);
});
