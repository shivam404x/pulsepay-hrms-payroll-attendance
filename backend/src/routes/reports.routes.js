const router = require('express').Router();
const ctrl = require('../controllers/reports.controller');
const { authenticate, authorizeRoles } = require('../middleware/auth');

router.use(authenticate, authorizeRoles('ADMIN', 'HR_MANAGER', 'FINANCE_MANAGER'));
router.get('/monthly-payroll', ctrl.monthlyPayroll);
router.get('/department-expenditure', ctrl.departmentExpenditure);
router.get('/attendance', ctrl.attendanceReport);
router.get('/explain', ctrl.explainAnalysis);

module.exports = router;
