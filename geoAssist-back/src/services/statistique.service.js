const Intervention = require('../models/Intervention.model');
const Secteur = require('../models/Secteur.model');
const AppError = require('../utils/AppError');
const { STATUTS } = require('../constants/statuts');

const DATE_ONLY = /^\d{4}-\d{2}-\d{2}$/;

/** "fin" given as a plain date (YYYY-MM-DD) includes the whole day. */
function toPeriod(debut, fin) {
  const start = DATE_ONLY.test(debut) ? new Date(`${debut}T00:00:00.000Z`) : new Date(debut);
  const end = DATE_ONLY.test(fin) ? new Date(`${fin}T23:59:59.999Z`) : new Date(fin);
  if (end < start) throw AppError.badRequest('"fin" must not be before "debut"');
  return { start, end };
}

/**
 * Per secteur, for the CONNECTED client and the chosen signalement period:
 * total, closed count, average delay signalement -> closure in minutes (null when nothing is closed).
 * Inactive secteurs are included as soon as they have interventions in the period.
 */
async function parSecteur(client, { debut, fin }) {
  const { start, end } = toPeriod(debut, fin);
  const isClosed = { $and: [{ $eq: ['$statut', STATUTS.TERMINEE] }, { $ne: ['$clotureLe', null] }] };

  return Intervention.aggregate([
    { $match: { client: client._id, creeLe: { $gte: start, $lte: end } } },
    {
      $group: {
        _id: '$secteur',
        total: { $sum: 1 },
        terminees: { $sum: { $cond: [isClosed, 1, 0] } },
        // average on CLOSED interventions only: $avg ignores the removed (missing) values, null if none
        delaiMoyenMinutes: {
          $avg: { $cond: [isClosed, { $divide: [{ $subtract: ['$clotureLe', '$creeLe'] }, 60000] }, '$$REMOVE'] },
        },
      },
    },
    { $lookup: { from: Secteur.collection.name, localField: '_id', foreignField: '_id', as: 'secteurDoc' } },
    { $unwind: '$secteurDoc' },
    {
      $project: {
        _id: 0,
        secteur: { _id: '$secteurDoc._id', code: '$secteurDoc.code', libelle: '$secteurDoc.libelle', actif: '$secteurDoc.actif' },
        total: 1,
        terminees: 1,
        delaiMoyenMinutes: { $round: ['$delaiMoyenMinutes', 1] },
      },
    },
    { $sort: { 'secteur.code': 1 } },
  ]);
}

module.exports = { parSecteur };