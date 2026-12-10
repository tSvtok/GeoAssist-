const Joi = require('joi');

// accepts YYYY-MM-DD or a full ISO date-time; must be a real date
const ISO = /^\d{4}-\d{2}-\d{2}(T\d{2}:\d{2}(:\d{2}(\.\d{1,3})?)?(Z|[+-]\d{2}:\d{2})?)?$/;
const isoDate = Joi.string().pattern(ISO).custom((value, helpers) =>
  Number.isNaN(new Date(value).getTime()) ? helpers.error('any.invalid') : value
).messages({ 'string.pattern.base': '{#label} must be an ISO date (YYYY-MM-DD)', 'any.invalid': '{#label} is not a valid date' });

// GET /api/statistiques/secteurs?debut=2026-01-01&fin=2026-12-31   (period of signalement)
const statistiquesQuerySchema = Joi.object({
  debut: isoDate.required(),
  fin: isoDate.required(),
});

module.exports = { statistiquesQuerySchema };