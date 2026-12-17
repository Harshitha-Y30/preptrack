const mongoose = require('mongoose');
const AppError = require('../utils/AppError');

/** Validates req[source] against a zod schema and replaces it with the parsed (trimmed/coerced) data. */
const validate = (schema, source = 'body') => (req, _res, next) => {
  const result = schema.safeParse(req[source] ?? {});
  if (!result.success) {
    const errors = result.error.issues.map((i) => ({ field: i.path.join('.'), message: i.message }));
    return next(new AppError(errors[0].message, 400, errors));
  }
  // req.query is a getter in newer Express, so store parsed values separately.
  req.valid = { ...(req.valid || {}), [source]: result.data };
  next();
};

/** Rejects malformed ObjectIds before they reach Mongoose. */
const validateObjectId = (param = 'id') => (req, _res, next) => {
  if (!mongoose.isValidObjectId(req.params[param])) return next(new AppError('Invalid id', 400));
  next();
};

module.exports = { validate, validateObjectId };
