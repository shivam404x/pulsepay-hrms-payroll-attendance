const { AppError, sendSuccess, asyncHandler } = require('../utils/apiResponse');
const { recordAudit } = require('../utils/audit');

const getSummary = asyncHandler(async (req, res) => {
  const [[totals]] = await req.db.query(
    `SELECT
       ROUND(COALESCE(SUM(CASE WHEN payroll_status = 'PAID' THEN net_salary ELSE 0 END), 0), 2) AS total_disbursed,
       ROUND(COALESCE(SUM(CASE WHEN payroll_status = 'PROCESSED' THEN net_salary ELSE 0 END), 0), 2) AS pending_disbursement,
       SUM(CASE WHEN payroll_status = 'PAID' THEN 1 ELSE 0 END) AS paid_slips_count,
       SUM(CASE WHEN payroll_status = 'PROCESSED' THEN 1 ELSE 0 END) AS pending_slips_count
     FROM payroll
     WHERE payroll_status != 'CANCELLED'`
  );

  const [deductionBreakdown] = await req.db.query(
    `SELECT pd.component_name, ROUND(SUM(pd.amount), 2) AS total_amount
     FROM payroll_details pd
     INNER JOIN payroll p ON pd.payroll_id = p.payroll_id
     WHERE pd.component_type = 'DEDUCTION' AND p.payroll_status != 'CANCELLED'
     GROUP BY pd.component_name
     ORDER BY total_amount DESC`
  );

  const [pendingPayrolls] = await req.db.query(
    `SELECT p.payroll_id, p.pay_year, p.pay_month, p.net_salary, p.payroll_status,
            e.employee_code, CONCAT(e.first_name, ' ', e.last_name) AS employee_name,
            e.bank_name, e.bank_account_no, d.department_name
     FROM payroll p
     INNER JOIN employees e ON p.employee_id = e.employee_id
     INNER JOIN departments d ON e.department_id = d.department_id
     WHERE p.payroll_status = 'PROCESSED'
     ORDER BY p.pay_year DESC, p.pay_month DESC, e.employee_code ASC
     LIMIT 50`
  );

  return sendSuccess(res, {
    totals,
    deductionBreakdown,
    pendingPayrolls,
  });
});

// Configurable Payroll Rules CRUD
const listRules = asyncHandler(async (req, res) => {
  const [rows] = await req.db.query('SELECT * FROM payroll_rules ORDER BY rule_type ASC, rule_id ASC');
  return sendSuccess(res, rows);
});

const createRule = asyncHandler(async (req, res) => {
  const { ruleCode, ruleName, ruleType, calculationMode, rateValue, thresholdAmount, isMandatory, isActive, description } = req.body;
  const [result] = await req.db.query(
    `INSERT INTO payroll_rules (
      rule_code, rule_name, rule_type, calculation_mode, rate_value,
      threshold_amount, is_mandatory, is_active, description
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      ruleCode,
      ruleName,
      ruleType,
      calculationMode,
      rateValue ?? 0,
      thresholdAmount ?? 0,
      isMandatory ?? 1,
      isActive ?? 1,
      description || null,
    ]
  );
  await recordAudit(req.db, {
    userId: req.user.userId,
    action: 'PAYROLL_RULE_CREATED',
    tableName: 'payroll_rules',
    recordId: result.insertId,
    newValues: req.body,
    ipAddress: req.ip,
  });
  const [rows] = await req.db.query('SELECT * FROM payroll_rules WHERE rule_id = ?', [result.insertId]);
  return sendSuccess(res, rows[0], 'Payroll rule created', null, 201);
});

const updateRule = asyncHandler(async (req, res) => {
  const id = Number(req.params.id);
  const [existing] = await req.db.query('SELECT * FROM payroll_rules WHERE rule_id = ?', [id]);
  if (!existing.length) throw new AppError('Payroll rule not found', 404);

  const { ruleName, ruleType, calculationMode, rateValue, thresholdAmount, isMandatory, isActive, description } = req.body;
  await req.db.query(
    `UPDATE payroll_rules
     SET rule_name = COALESCE(?, rule_name),
         rule_type = COALESCE(?, rule_type),
         calculation_mode = COALESCE(?, calculation_mode),
         rate_value = COALESCE(?, rate_value),
         threshold_amount = COALESCE(?, threshold_amount),
         is_mandatory = COALESCE(?, is_mandatory),
         is_active = COALESCE(?, is_active),
         description = COALESCE(?, description)
     WHERE rule_id = ?`,
    [
      ruleName ?? null,
      ruleType ?? null,
      calculationMode ?? null,
      rateValue ?? null,
      thresholdAmount ?? null,
      isMandatory ?? null,
      isActive ?? null,
      description ?? null,
      id,
    ]
  );

  await recordAudit(req.db, {
    userId: req.user.userId,
    action: 'PAYROLL_RULE_UPDATED',
    tableName: 'payroll_rules',
    recordId: id,
    newValues: req.body,
    ipAddress: req.ip,
  });

  const [rows] = await req.db.query('SELECT * FROM payroll_rules WHERE rule_id = ?', [id]);
  return sendSuccess(res, rows[0], 'Payroll rule updated');
});

const deleteRule = asyncHandler(async (req, res) => {
  const id = Number(req.params.id);
  const [result] = await req.db.query('DELETE FROM payroll_rules WHERE rule_id = ?', [id]);
  if (!result.affectedRows) throw new AppError('Payroll rule not found', 404);
  return sendSuccess(res, null, 'Payroll rule deleted');
});

// Configurable Tax Slabs CRUD
const listTaxSlabs = asyncHandler(async (req, res) => {
  const [rows] = await req.db.query('SELECT * FROM tax_slabs ORDER BY min_annual_income ASC');
  return sendSuccess(res, rows);
});

const createTaxSlab = asyncHandler(async (req, res) => {
  const { slabName, minAnnualIncome, maxAnnualIncome, taxRatePercent, fixedSurcharge, isActive } = req.body;
  const [result] = await req.db.query(
    `INSERT INTO tax_slabs (slab_name, min_annual_income, max_annual_income, tax_rate_percent, fixed_surcharge, is_active)
     VALUES (?, ?, ?, ?, ?, ?)`,
    [slabName, minAnnualIncome, maxAnnualIncome || null, taxRatePercent, fixedSurcharge ?? 0, isActive ?? 1]
  );
  const [rows] = await req.db.query('SELECT * FROM tax_slabs WHERE slab_id = ?', [result.insertId]);
  return sendSuccess(res, rows[0], 'Tax slab created', null, 201);
});

const updateTaxSlab = asyncHandler(async (req, res) => {
  const id = Number(req.params.id);
  const [existing] = await req.db.query('SELECT * FROM tax_slabs WHERE slab_id = ?', [id]);
  if (!existing.length) throw new AppError('Tax slab not found', 404);

  const { slabName, minAnnualIncome, maxAnnualIncome, taxRatePercent, fixedSurcharge, isActive } = req.body;
  await req.db.query(
    `UPDATE tax_slabs
     SET slab_name = COALESCE(?, slab_name),
         min_annual_income = COALESCE(?, min_annual_income),
         max_annual_income = ?,
         tax_rate_percent = COALESCE(?, tax_rate_percent),
         fixed_surcharge = COALESCE(?, fixed_surcharge),
         is_active = COALESCE(?, is_active)
     WHERE slab_id = ?`,
    [
      slabName ?? null,
      minAnnualIncome ?? null,
      maxAnnualIncome === undefined ? existing[0].max_annual_income : (maxAnnualIncome || null),
      taxRatePercent ?? null,
      fixedSurcharge ?? null,
      isActive ?? null,
      id,
    ]
  );
  const [rows] = await req.db.query('SELECT * FROM tax_slabs WHERE slab_id = ?', [id]);
  return sendSuccess(res, rows[0], 'Tax slab updated');
});

const deleteTaxSlab = asyncHandler(async (req, res) => {
  const id = Number(req.params.id);
  const [result] = await req.db.query('DELETE FROM tax_slabs WHERE slab_id = ?', [id]);
  if (!result.affectedRows) throw new AppError('Tax slab not found', 404);
  return sendSuccess(res, null, 'Tax slab deleted');
});

module.exports = {
  getSummary,
  listRules,
  createRule,
  updateRule,
  deleteRule,
  listTaxSlabs,
  createTaxSlab,
  updateTaxSlab,
  deleteTaxSlab,
};
