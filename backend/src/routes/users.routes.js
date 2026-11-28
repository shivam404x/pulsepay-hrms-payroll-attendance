const router = require('express').Router();
const { z } = require('zod');
const ctrl = require('../controllers/users.controller');
const { authenticate, authorizeRoles } = require('../middleware/auth');
const { validateBody } = require('../middleware/validate');

router.use(authenticate);
router.get('/audit-logs', authorizeRoles('ADMIN', 'FINANCE_MANAGER'), ctrl.getAuditLogs);
router.get('/roles', authorizeRoles('ADMIN'), ctrl.listRoles);
router.get('/', authorizeRoles('ADMIN'), ctrl.list);

router.post('/', authorizeRoles('ADMIN'), validateBody(z.object({
  employeeId: z.coerce.number().int().positive().nullable().optional(),
  username: z.string().min(3).max(60),
  email: z.string().email(),
  password: z.string().min(6),
  roleId: z.coerce.number().int().positive(),
  isActive: z.coerce.number().int().min(0).max(1).optional(),
})), ctrl.create);

router.put('/:id', authorizeRoles('ADMIN'), validateBody(z.object({
  employeeId: z.coerce.number().int().positive().nullable().optional(),
  username: z.string().min(3).max(60).optional(),
  email: z.string().email().optional(),
  password: z.string().min(6).optional(),
  roleId: z.coerce.number().int().positive().optional(),
  isActive: z.coerce.number().int().min(0).max(1).optional(),
})), ctrl.update);

module.exports = router;
