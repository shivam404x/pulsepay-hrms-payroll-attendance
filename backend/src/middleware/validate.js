const { AppError } = require('../utils/apiResponse');

function validateBody(schema) {
  return (req, res, next) => {
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      const issues = parsed.error.issues.map((i) => ({
        field: i.path.join('.'),
        message: i.message,
      }));
      return next(new AppError('Validation failed', 400, issues));
    }
    req.body = parsed.data;
    return next();
  };
}

module.exports = { validateBody };
