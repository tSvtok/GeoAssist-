const Joi = require('joi');
const { pointSchema } = require('./geojson.validator');

// PATCH /api/techniciens/me/position
// The timestamp is set by the SERVER (point + timestamp are saved together); any client value is ignored.
const positionSchema = Joi.object({
  location: pointSchema.required(),
});

// PATCH /api/techniciens/me/disponibilite  (a real boolean, not "true" / 1)
const disponibiliteSchema = Joi.object({
  disponible: Joi.boolean().strict().required(),
});

module.exports = { positionSchema, disponibiliteSchema };