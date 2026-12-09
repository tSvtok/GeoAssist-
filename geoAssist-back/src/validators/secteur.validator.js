const Joi = require('joi');

// GET /api/secteurs?actif=true
const listSecteursQuerySchema = Joi.object({
  actif: Joi.boolean(),
});

module.exports = { listSecteursQuerySchema };