const Joi = require('joi');
const { STATUTS } = require('../constants/statuts');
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

module.exports = { createInterventionSchema, listInterventionsQuerySchema, addNoteSchema };