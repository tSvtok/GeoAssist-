const Joi = require('joi');

const objectId = Joi.string().hex().length(24).messages({
  'string.hex': '{#label} must be a valid id',
  'string.length': '{#label} must be a valid id',
});

const idParamSchema = Joi.object({ id: objectId.required() });

module.exports = { objectId, idParamSchema };