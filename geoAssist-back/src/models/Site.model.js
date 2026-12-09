const { Schema, model } = require('mongoose');
const pointSchema = require('./schemas/point.schema');

const siteSchema = new Schema(
  {
    nom: { type: String, required: [true, 'nom is required'], trim: true },
    adresse: { type: String, required: [true, 'adresse is required'], trim: true },
    client: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    // secteur and location are frozen after the first signalement (enforced in site.service)
    secteur: { type: Schema.Types.ObjectId, ref: 'Secteur', required: true },
    location: { type: pointSchema, required: [true, 'location is required'] },
  },
  { timestamps: true }
);

siteSchema.index({ location: '2dsphere' });

module.exports = model('Site', siteSchema);