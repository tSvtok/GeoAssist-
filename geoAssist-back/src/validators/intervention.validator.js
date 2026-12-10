const Joi = require('joi');
const { STATUTS, STATUT_API_MAP } = require('../constants/statuts');
const { objectId } = require('./common.validator');

// POST /api/interventions  (statut, client, secteur, location are set by the server)
const createInterventionSchema = Joi.object({
  titre: Joi.string().trim().min(1).max(150).required(),
  description: Joi.string().trim().min(1).max(2000).required(),
  site: objectId.required(),
});

// GET /api/interventions?statut=...&secteur=...   (filters combine)
const listInterventionsQuerySchema = Joi.object({
  statut: Joi.string().uppercase().valid(...Object.values(STATUTS)),
  secteur: objectId,
});

// POST /api/interventions/:id/notes  (auteur and date are set by the server)
const addNoteSchema = Joi.object({
  texte: Joi.string().trim().min(1).max(1000).required(),
});

// PATCH /api/interventions/:id/statut   { "statut": "en_cours" | "terminee" }
const changerStatutSchema = Joi.object({
  statut: Joi.string().lowercase().valid(...Object.keys(STATUT_API_MAP)).required(),
});

// search radius in km, 0.1 to 50 (GET /proches?rayon=  and  PATCH /:id/prise-en-charge  { rayon })
const rayon = Joi.number().min(0.1).max(50).required();
const prochesQuerySchema = Joi.object({ rayon });
const priseEnChargeSchema = Joi.object({ rayon });

module.exports = {
  createInterventionSchema,
  listInterventionsQuerySchema,
  addNoteSchema,
  prochesQuerySchema,
  priseEnChargeSchema,
  changerStatutSchema,
};