const router = require('express').Router();
const { z } = require('zod');
const ctrl = require('../controllers/employees.controller');
const { authenticate, authorizeRoles } = require('../middleware/auth');
const { validateBody } = require('../middleware/validate');

const createEmployeeSchema = z.object({
  employeeCode: z.string().min(2).max(20),
  firstName: z.string().min(1).max(60),
  lastName: z.string().min(1).max(60),
  email: z.string().email(),
  phone: z.string().min(6).max(25),
  hireDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  employmentStatus: z.enum(['ACTIVE', 'ON_LEAVE', 'PROBATION', 'TERMINATED']).optional(),
  employmentType: z.enum(['FULL_TIME', 'CONTRACT', 'INTERN']).optional(),
  departmentId: z.coerce.number().int().positive(),
  designationId: z.coerce.number().int().positive(),
  managerId: z.coerce.number().int().positive().nullable().optional(),
  bankAccountNo: z.string().min(4).max(40),
  bankName: z.string().min(2).max(80),
  ifscOrRouting: z.string().min(4).max(30),
  taxIdentifier: z.string().min(4).max(30),
  basicSalary: z.coerce.number().positive().optional(),
  hraPercent: z.coerce.number().min(0).max(100).optional(),
  transportAllowance: z.coerce.number().min(0).optional(),
  medicalAllowance: z.coerce.number().min(0).optional(),
  specialAllowance: z.coerce.number().min(0).optional(),
  overtimeHourlyRate: z.coerce.number().min(0).optional(),
});

const updateEmployeeSchema = createEmployeeSchema.partial();

router.use(authenticate);
router.get('/', ctrl.list);
router.get('/:id', ctrl.getById);
router.post('/', authorizeRoles('ADMIN', 'HR_MANAGER'), validateBody(createEmployeeSchema), ctrl.create);
router.put('/:id', authorizeRoles('ADMIN', 'HR_MANAGER'), validateBody(updateEmployeeSchema), ctrl.update);
router.delete('/:id', authorizeRoles('ADMIN'), ctrl.remove);

module.exports = router;
