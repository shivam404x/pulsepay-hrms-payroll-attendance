const router = require('express').Router();
const { z } = require('zod');
const ctrl = require('../controllers/designations.controller');
const { authenticate, authorizeRoles } = require('../middleware/auth');
const { validateBody } = require('../middleware/validate');

const desigSchema = z.object({
  designationCode: z.string().min(2).max(20),
  title: z.string().min(2).max(100),
  gradeLevel: z.string().min(1).max(20),
  minSalary: z.coerce.number().min(0),
  maxSalary: z.coerce.number().min(0),
});

router.use(authenticate);
router.get('/', ctrl.list);
router.post('/', authorizeRoles('ADMIN', 'HR_MANAGER'), validateBody(desigSchema), ctrl.create);
router.put('/:id', authorizeRoles('ADMIN', 'HR_MANAGER'), validateBody(desigSchema.partial()), ctrl.update);
router.delete('/:id', authorizeRoles('ADMIN'), ctrl.remove);

module.exports = router;
