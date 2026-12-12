const Secteur = require('../models/Secteur.model');
const AppError = require('../utils/AppError');
const { getBoundary, hasBoundaryFeature, pointInGeometry } = require('../utils/sectorBoundaries');

const list = async ({ actif } = {}) => {
  const filter = actif === undefined ? {} : { actif };
  const secteurs = await Secteur.find(filter).sort({ code: 1 }).lean();
  return secteurs.map((secteur) => ({ ...secteur, geometry: getBoundary(secteur.code) }));
};

/*
  Returns the secteur if it exists AND is active, otherwise 400
  Reused by site.service and intervention.service (DRY)
 */
async function assertActive(secteurId) {
  const secteur = await Secteur.findById(secteurId);
  if (!secteur) throw AppError.badRequest('Unknown secteur');
  if (!secteur.actif) throw AppError.badRequest('This secteur is not active');
  return secteur;
}

async function assertLocationInSector(secteurId, location) {
  const secteur = await Secteur.findById(secteurId).select('code');
  if (!secteur) throw AppError.badRequest('Unknown secteur');

  if (!hasBoundaryFeature(secteur.code)) {
    throw new Error(`Missing GeoJSON boundary feature for secteur ${secteur.code}`);
  }
  const boundary = getBoundary(secteur.code);
  if (boundary && !pointInGeometry(location.coordinates, boundary)) {
    throw AppError.badRequest(`La position du site doit se trouver dans le secteur sélectionné (${secteur.code}).`);
  }
}

module.exports = { list, assertActive, assertLocationInSector };
