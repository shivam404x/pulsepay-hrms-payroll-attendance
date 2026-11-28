const router = require('express').Router();
const { z } = require('zod');
const ctrl = require('../controllers/finance.controller');
const { authenticate, authorizeRoles } = require('../middleware/auth');
const { validateBody } = require('../middleware/validate');

const ruleSchema = z.object({
  ruleCode: z.string().min(2).max(30),
  ruleName: z.string().min(2).max(100),
  ruleType: z.enum(['EARNING', 'DEDUCTION']),
  calculationMode: z.enum(['PERCENT_OF_BASIC', 'PERCENT_OF_GROSS', 'FIXED', 'PROGRESSIVE_TAX_SLAB']),
  rateValue: z.coerce.number().min(0),
  thresholdAmount: z.coerce.number().min(0).optional(),
  isMandatory: z.coerce.number().int().min(0).max(1).optional(),
  isActive: z.coerce.number().int().min(0).max(1).optional(),
  description: z.string().max(255).nullable().optional(),
});

const slabSchema = z.object({
  slabName: z.string().min(2).max(80),
  minAnnualIncome: z.coerce.number().min(0),
  maxAnnualIncome: z.coerce.number().positive().nullable().optional(),
  taxRatePercent: z.coerce.number().min(0).max(100),
  fixedSurcharge: z.coerce.number().min(0).optional(),
  isActive: z.coerce.number().int().min(0).max(1).optional(),
});

router.use(authenticate, authorizeRoles('ADMIN', 'FINANCE_MANAGER'));
router.get('/summary', ctrl.getSummary);
router.get('/rules', ctrl.listRules);
router.post('/rules', validateBody(ruleSchema), ctrl.createRule);
router.put('/rules/:id', validateBody(ruleSchema.partial()), ctrl.updateRule);
router.delete('/rules/:id', ctrl.deleteRule);

router.get('/tax-slabs', ctrl.listTaxSlabs);
router.post('/tax-slabs', validateBody(slabSchema), ctrl.createTaxSlab);
router.put('/tax-slabs/:id', validateBody(slabSchema.partial()), ctrl.updateTaxSlab);
router.delete('/tax-slabs/:id', ctrl.deleteTaxSlab);

module.exports = router;
