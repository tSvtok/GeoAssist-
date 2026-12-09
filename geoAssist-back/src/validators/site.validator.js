const Joi = require('joi');
const { objectId } = require('./common.validator');
const { pointSchema } = require('./geojson.validator');

const createSiteSchema = Joi.object({
  nom: Joi.string().trim().min(1).max(120).required(),
  adresse: Joi.string().trim().min(1).max(250).required(),
  secteur: objectId.required(),
  location: pointSchema.required(),
});

// secteur / location are accepted but refused (409) once the site has a signalement
const updateSiteSchema = Joi.object({
  nom: Joi.string().trim().min(1).max(120),
  adresse: Joi.string().trim().min(1).max(250),
  secteur: objectId,
  location: pointSchema,
}).min(1);

module.exports = { createSiteSchema, updateSiteSchema };