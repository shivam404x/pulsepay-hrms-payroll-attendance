const router = require('express').Router();
const { z } = require('zod');
const ctrl = require('../controllers/salary.controller');
const { authenticate, authorizeRoles } = require('../middleware/auth');
const { validateBody } = require('../middleware/validate');

router.use(authenticate);
router.get('/', ctrl.list);
router.post('/', authorizeRoles('ADMIN', 'FINANCE_MANAGER'), validateBody(z.object({
  employeeId: z.coerce.number().int().positive(),
  effectiveFrom: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  basicSalary: z.coerce.number().positive(),
  hraPercent: z.coerce.number().min(0).max(100),
  transportAllowance: z.coerce.number().min(0),
  medicalAllowance: z.coerce.number().min(0),
  specialAllowance: z.coerce.number().min(0),
  overtimeHourlyRate: z.coerce.number().min(0),
})), ctrl.upsertStructure);

module.exports = router;
