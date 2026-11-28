const router = require('express').Router();
const { z } = require('zod');
const ctrl = require('../controllers/departments.controller');
const { authenticate, authorizeRoles } = require('../middleware/auth');
const { validateBody } = require('../middleware/validate');

const deptSchema = z.object({
  departmentCode: z.string().min(2).max(20),
  departmentName: z.string().min(2).max(100),
  location: z.string().min(2).max(100).optional(),
  budget: z.coerce.number().min(0).optional(),
  managerEmployeeId: z.coerce.number().int().positive().nullable().optional(),
});

router.use(authenticate);
router.get('/', ctrl.list);
router.post('/', authorizeRoles('ADMIN', 'HR_MANAGER'), validateBody(deptSchema), ctrl.create);
router.put('/:id', authorizeRoles('ADMIN', 'HR_MANAGER'), validateBody(deptSchema.partial()), ctrl.update);
router.delete('/:id', authorizeRoles('ADMIN'), ctrl.remove);

module.exports = router;
