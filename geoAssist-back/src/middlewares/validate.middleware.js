const AppError = require('../utils/AppError');

/**
 * validate(schema, source)  ->  source: 'body' | 'query' | 'params'
 * - unknown keys are stripped, all errors are reported at once (400)
 * - the cleaned value is stored in req.validated[source]
 *   (Express 5: req.query is read-only, so we never reassign it)
 */
const validate = (schema, source = 'body') => (req, res, next) => {
  const { error, value } = schema.validate(req[source], {
    abortEarly: false,
    stripUnknown: true,
  });

  if (error) {
    return next(AppError.badRequest(error.details.map((d) => d.message).join('; ')));
  }

  req.validated = { ...req.validated, [source]: value };
  if (source === 'body') req.body = value;
  next();
};

module.exports = validate;