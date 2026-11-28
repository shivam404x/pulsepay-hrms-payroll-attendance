const router = require('express').Router();
const { z } = require('zod');
const ctrl = require('../controllers/leaves.controller');
const { authenticate, authorizeRoles } = require('../middleware/auth');
const { validateBody } = require('../middleware/validate');

router.use(authenticate);
router.get('/', ctrl.list);
router.get('/types', ctrl.getTypes);
router.get('/balances', ctrl.getBalances);

router.post('/', validateBody(z.object({
  employeeId: z.coerce.number().int().positive().optional(),
  leaveTypeId: z.coerce.number().int().positive(),
  startDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  endDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  reason: z.string().min(3).max(500),
})), ctrl.apply);

router.patch('/:id/review', authorizeRoles('ADMIN', 'HR_MANAGER'), validateBody(z.object({
  decision: z.enum(['APPROVED', 'REJECTED']),
  comment: z.string().max(255).optional(),
})), ctrl.review);

router.patch('/:id/cancel', ctrl.cancel);

module.exports = router;
