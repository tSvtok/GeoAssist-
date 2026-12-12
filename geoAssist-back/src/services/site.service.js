const Site = require('../models/Site.model');
const Intervention = require('../models/Intervention.model');
const AppError = require('../utils/AppError');
const secteurService = require('./secteur.service');

const sameCoordinates = (a, b) => a.coordinates[0] === b.coordinates[0] && a.coordinates[1] === b.coordinates[1];

const hasInterventions = (siteId) => Intervention.exists({ site: siteId });

/* Sites of the connected client with a `verrouille` flag (secteur + point frozen). */
async function listForClient(clientId) {
  const sites = await Site.find({ client: clientId }).populate('secteur', 'code libelle actif').sort({ nom: 1 }).lean();

  const lockedIds = new Set(
    (await Intervention.distinct('site', { site: { $in: sites.map((s) => s._id) } })).map(String)
  );
  return sites.map((s) => ({ ...s, verrouille: lockedIds.has(String(s._id)) }));
}

/* The owner always comes from the session, never from the request body */
async function create(clientId, { nom, adresse, secteur, location }) {
  await secteurService.assertActive(secteur);
  await secteurService.assertLocationInSector(secteur, location);
  return Site.create({ nom, adresse, secteur, location, client: clientId });
}

async function update(clientId, siteId, changes) {
  const site = await Site.findById(siteId);
  if (!site) throw AppError.notFound('Site not found');
  if (String(site.client) !== String(clientId)) throw AppError.forbidden('This site belongs to another client');

  const secteurChanges = changes.secteur !== undefined && String(changes.secteur) !== String(site.secteur);
  const locationChanges = changes.location !== undefined && !sameCoordinates(changes.location, site.location);

  if (secteurChanges || locationChanges) {
    if (await hasInterventions(site._id)) {
      throw AppError.conflict('Secteur and position are frozen once the site has a signalement');
    }
    if (secteurChanges) await secteurService.assertActive(changes.secteur);
  }
  await secteurService.assertLocationInSector(
    changes.secteur !== undefined ? changes.secteur : site.secteur,
    changes.location !== undefined ? changes.location : site.location
  );

  // nom / adresse are always editable
  ['nom', 'adresse'].forEach((f) => changes[f] !== undefined && (site[f] = changes[f]));
  if (secteurChanges) site.secteur = changes.secteur;
  if (locationChanges) site.location = changes.location;

  return site.save();
}

module.exports = { listForClient, create, update };