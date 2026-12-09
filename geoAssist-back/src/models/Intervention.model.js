const { Schema, model } = require('mongoose');
const { STATUTS } = require('../constants/statuts');
const pointSchema = require('./schemas/point.schema');

const STATUT_VALUES = Object.values(STATUTS);

// Note: embedded in the intervention (composition in the class diagram)
const noteSchema = new Schema({
  texte: {
    type: String,
    required: [true, 'texte is required'],
    trim: true,
    minlength: [1, 'texte must not be empty'],
    maxlength: [1000, 'texte must not exceed 1000 characters'],
  },
  auteur: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  date: { type: Date, default: Date.now },
});

// HistoriqueStatut: embedded, one entry per successful transition (creation included)
const historiqueSchema = new Schema(
  {
    statut: { type: String, enum: STATUT_VALUES, required: true },
    acteur: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    date: { type: Date, default: Date.now },
  },
  { _id: false }
);

const interventionSchema = new Schema({
  titre: { type: String, required: [true, 'titre is required'], trim: true, maxlength: 150 },
  description: { type: String, required: [true, 'description is required'], trim: true, maxlength: 2000 },

  client: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  site: { type: Schema.Types.ObjectId, ref: 'Site', required: true },
  secteur: { type: Schema.Types.ObjectId, ref: 'Secteur', required: true },
  technicien: { type: Schema.Types.ObjectId, ref: 'User', default: null },

  // COPY of the site position, so $geoNear can run directly on this collection
  location: { type: pointSchema, required: [true, 'location is required'] },

  statut: { type: String, enum: STATUT_VALUES, default: STATUTS.A_PRENDRE_EN_CHARGE, required: true },
  creeLe: { type: Date, default: Date.now },
  clotureLe: { type: Date, default: null },

  notes: { type: [noteSchema], default: [] },
  historique: {
    type: [historiqueSchema],
    validate: [(h) => h.length >= 1, 'historique must contain at least the creation entry'],
  },
});

/* ---------------- Indexes ---------------- */

// REQUIRED: geospatial index used by $geoNear (proximity search)
interventionSchema.index({ location: '2dsphere' });

// client list with combined filters (statut + secteur)
interventionSchema.index({ client: 1, statut: 1, secteur: 1 });

// technician missions
interventionSchema.index({ technicien: 1, statut: 1 });

// statistics: client + period of signalement
interventionSchema.index({ client: 1, creeLe: 1 });

// DB-level guarantee: a technician can have only ONE active mission (AFFECTEE or EN_COURS)
interventionSchema.index(
  { technicien: 1 },
  {
    unique: true,
    partialFilterExpression: { statut: { $in: [STATUTS.AFFECTEE, STATUTS.EN_COURS] } },
  }
);

module.exports = model('Intervention', interventionSchema);