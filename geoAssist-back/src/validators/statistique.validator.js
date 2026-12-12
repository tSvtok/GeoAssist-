const Joi = require('joi');

// accepts YYYY-MM-DD or a full ISO date-time; must be a real date
const ISO = /^\d{4}-\d{2}-\d{2}(T\d{2}:\d{2}(:\d{2}(\.\d{1,3})?)?(Z|[+-]\d{2}:\d{2})?)?$/;
const isoDate = Joi.string().pattern(ISO).custom((value, helpers) =>
  {
    if (Number.isNaN(new Date(value).getTime())) return helpers.error('any.invalid');
    if (/^\d{4}-\d{2}-\d{2}$/.test(value)) {
      const [year, month, day] = value.split('-').map(Number);
      const date = new Date(Date.UTC(year, month - 1, day));
      if (date.getUTCFullYear() !== year || date.getUTCMonth() !== month - 1 || date.getUTCDate() !== day) {
        return helpers.error('any.invalid');
      }
    }
    return value;
  }
).messages({ 'string.pattern.base': '{#label} must be an ISO date (YYYY-MM-DD)', 'any.invalid': '{#label} is not a valid date' });

// GET /api/statistiques/secteurs?debut=2026-01-01&fin=2026-12-31   (period of signalement)
const statistiquesQuerySchema = Joi.object({
  debut: isoDate.required(),
  fin: isoDate.required(),
});

module.exports = { statistiquesQuerySchema };