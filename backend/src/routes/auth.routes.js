const router = require('express').Router();
const { z } = require('zod');
const ctrl = require('../controllers/auth.controller');
const { authenticate } = require('../middleware/auth');
const { validateBody } = require('../middleware/validate');

router.post('/login', validateBody(z.object({
  identifier: z.string().min(2),
  password: z.string().min(4),
})), ctrl.login);

router.get('/me', authenticate, ctrl.getMe);

router.post('/change-password', authenticate, validateBody(z.object({
  currentPassword: z.string().min(4),
  newPassword: z.string().min(6),
})), ctrl.changePassword);

module.exports = router;
