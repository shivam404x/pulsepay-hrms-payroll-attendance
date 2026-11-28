const router = require('express').Router();
const { z } = require('zod');
const ctrl = require('../controllers/payroll.controller');
const { authenticate, authorizeRoles } = require('../middleware/auth');
const { validateBody } = require('../middleware/validate');

router.use(authenticate);
router.get('/', ctrl.list);
router.get('/:id/payslip', ctrl.getPayslip);

router.post('/process-single', authorizeRoles('ADMIN', 'FINANCE_MANAGER'), validateBody(z.object({
  employeeId: z.coerce.number().int().positive(),
  year: z.coerce.number().int().min(2020).max(2100),
  month: z.coerce.number().int().min(1).max(12),
})), ctrl.processSingle);

router.post('/process-batch', authorizeRoles('ADMIN', 'FINANCE_MANAGER'), validateBody(z.object({
  departmentId: z.coerce.number().int().positive().nullable().optional(),
  year: z.coerce.number().int().min(2020).max(2100),
  month: z.coerce.number().int().min(1).max(12),
})), ctrl.processBatch);

router.patch('/:id/pay', authorizeRoles('ADMIN', 'FINANCE_MANAGER'), validateBody(z.object({
  paymentReference: z.string().min(3).max(100).optional(),
  paymentMethod: z.enum(['BANK_TRANSFER', 'NEFT', 'RTGS', 'ACH', 'CHEQUE']).optional(),
})), ctrl.markPaid);

router.post('/batch-pay', authorizeRoles('ADMIN', 'FINANCE_MANAGER'), validateBody(z.object({
  year: z.coerce.number().int().min(2020).max(2100),
  month: z.coerce.number().int().min(1).max(12),
  paymentMethod: z.enum(['BANK_TRANSFER', 'NEFT', 'RTGS', 'ACH', 'CHEQUE']).optional(),
})), ctrl.batchPay);

module.exports = router;
