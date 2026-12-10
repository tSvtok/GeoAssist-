const Joi = require('joi');

const loginSchema = Joi.object({
  email: Joi.string().trim().lowercase().email({ tlds: { allow: false } }).required(),
  motDePasse: Joi.string().min(1).max(128).required(),
});

module.exports = { loginSchema };
