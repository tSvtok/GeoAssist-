const { Schema, model } = require('mongoose');

const secteurSchema = new Schema(
  {
    // normalized (trim + uppercase) ex "CASA-NORD"
    code: {
      type: String,
      required: [true, 'code is required'],
      unique: true,
      trim: true,
      uppercase: true,
    },
    libelle: {
      type: String,
      required: [true, 'libelle is required'],
      trim: true,
    },
    actif: { type: Boolean, default: true },
  },
  { timestamps: true }
);

module.exports = model('Secteur', secteurSchema);