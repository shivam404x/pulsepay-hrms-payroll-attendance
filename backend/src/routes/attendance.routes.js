const router = require('express').Router();
const { z } = require('zod');
const ctrl = require('../controllers/attendance.controller');
const { authenticate, authorizeRoles } = require('../middleware/auth');
const { validateBody } = require('../middleware/validate');

const statusEnum = z.enum(['PRESENT', 'ABSENT', 'HALF_DAY', 'LATE', 'WORK_FROM_HOME', 'ON_LEAVE', 'HOLIDAY']);

router.use(authenticate);
router.get('/', ctrl.list);
router.get('/summary', ctrl.summary);
router.post('/check-in', ctrl.checkIn);
router.post('/check-out', ctrl.checkOut);
router.post('/mark', authorizeRoles('ADMIN', 'HR_MANAGER'), validateBody(z.object({
  employeeId: z.coerce.number().int().positive(),
  attendanceDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  checkInTime: z.string().nullable().optional(),
  checkOutTime: z.string().nullable().optional(),
  status: statusEnum,
  remarks: z.string().max(255).nullable().optional(),
})), ctrl.markAttendance);
router.post('/bulk-mark', authorizeRoles('ADMIN', 'HR_MANAGER'), validateBody(z.object({
  attendanceDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  records: z.array(z.object({
    employeeId: z.coerce.number().int().positive(),
    status: statusEnum,
    checkInTime: z.string().optional(),
    checkOutTime: z.string().optional(),
    remarks: z.string().optional(),
  })).min(1),
})), ctrl.bulkMarkAttendance);

module.exports = router;
