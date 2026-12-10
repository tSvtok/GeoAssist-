const Intervention = require('../models/Intervention.model');
const Site = require('../models/Site.model');
const Secteur = require('../models/Secteur.model');
const { STATUTS } = require('../constants/statuts');
const technicienService = require('./technicien.service');

const MAX_RESULTS = 5;

/**
 * Proximity aggregation pipeline.
 *  1. $geoNear (MUST be the first stage): uses the 2dsphere index, applies the maximum distance
 *     (= chosen radius), keeps open requests only, sorts by distance and returns it in km.
 *  2. $limit 5
 *  3. $lookup site + secteur, then a limited $project
 */
function buildPipeline(coordinates, rayonKm) {
  return [
    {
      $geoNear: {
        near: { type: 'Point', coordinates },
        distanceField: 'distanceKm',
        distanceMultiplier: 0.001,                       // meters -> kilometers
        maxDistance: rayonKm * 1000,                     // radius in meters
        spherical: true,
        query: { statut: STATUTS.A_PRENDRE_EN_CHARGE },  // taken / started / closed are excluded
      },
    },
    { $limit: MAX_RESULTS },
    { $lookup: { from: Site.collection.name, localField: 'site', foreignField: '_id', as: 'siteDoc' } },
    { $lookup: { from: Secteur.collection.name, localField: 'secteur', foreignField: '_id', as: 'secteurDoc' } },
    { $unwind: '$siteDoc' },
    { $unwind: '$secteurDoc' },
    {
      $project: {
        _id: 1,
        titre: 1,
        site: '$siteDoc.nom',
        secteur: { code: '$secteurDoc.code', libelle: '$secteurDoc.libelle' },
        distanceKm: { $round: ['$distanceKm', 2] },
      },
    },
  ];
}

/** Open requests near the technician's LAST position (eligibility required). */
async function findNearby(user, rayonKm) {
  await technicienService.assertEligible(user);
  const coordinates = [...user.location.coordinates];
  return Intervention.aggregate(buildPipeline(coordinates, rayonKm));
}

module.exports = { findNearby, buildPipeline, MAX_RESULTS };