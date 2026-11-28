const router = require('express').Router();

router.use('/auth', require('./auth.routes'));
router.use('/dashboard', require('./dashboard.routes'));
router.use('/employees', require('./employees.routes'));
router.use('/departments', require('./departments.routes'));
router.use('/designations', require('./designations.routes'));
router.use('/attendance', require('./attendance.routes'));
router.use('/leaves', require('./leaves.routes'));
router.use('/salary-structures', require('./salary.routes'));
router.use('/payroll', require('./payroll.routes'));
router.use('/finance', require('./finance.routes'));
router.use('/reports', require('./reports.routes'));
router.use('/users', require('./users.routes'));

module.exports = router;
