const Secteur = require('../models/Secteur.model');
const AppError = require('../utils/AppError');

const list = ({ actif } = {}) => {
  const filter = actif === undefined ? {} : { actif };
  return Secteur.find(filter).sort({ code: 1 });
};

/**
 * Returns the secteur if it exists AND is active, otherwise 400.
 * Reused by site.service and intervention.service (DRY).
 */
async function assertActive(secteurId) {
  const secteur = await Secteur.findById(secteurId);
  if (!secteur) throw AppError.badRequest('Unknown secteur');
  if (!secteur.actif) throw AppError.badRequest('This secteur is not active');
  return secteur;
}

module.exports = { list, assertActive };