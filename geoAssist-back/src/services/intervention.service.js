const Intervention = require('../models/Intervention.model');
const Site = require('../models/Site.model');
const AppError = require('../utils/AppError');
const ROLES = require('../constants/roles');
const { STATUTS } = require('../constants/statuts');
const secteurService = require('./secteur.service');

const idOf = (ref) => String(ref && ref._id ? ref._id : ref);

// Populate used for the detail view (journal included)
const DETAIL_POPULATE = [
  { path: 'site', select: 'nom adresse location' },
  { path: 'secteur', select: 'code libelle actif' },
  { path: 'client', select: 'nom' },
  { path: 'technicien', select: 'nom' },
  { path: 'notes.auteur', select: 'nom role' },
  { path: 'historique.acteur', select: 'nom role' },
];

// A participant = the client who reported it OR the technician assigned to it
function assertParticipant(intervention, user) {
  const isAuthor = idOf(intervention.client) === idOf(user._id);
  const isAssigned = intervention.technicien && idOf(intervention.technicien) === idOf(user._id);
  if (!isAuthor && !isAssigned) {
    throw AppError.forbidden('You do not have access to this intervention');
  }
}

/** Client reports a breakdown on one of his sites (active secteur only). */
async function create(client, { titre, description, site: siteId }) {
  const site = await Site.findById(siteId);
  if (!site) throw AppError.notFound('Site not found');
  if (idOf(site.client) !== idOf(client._id)) throw AppError.forbidden('This site belongs to another client');
  await secteurService.assertActive(site.secteur);

  const now = new Date();
  return Intervention.create({
    titre,
    description,
    client: client._id,                       // author = session, never the body
    site: site._id,
    secteur: site.secteur,
    location: { type: 'Point', coordinates: [...site.location.coordinates] }, // COPY of the site point
    statut: STATUTS.A_PRENDRE_EN_CHARGE,
    creeLe: now,
    historique: [{ statut: STATUTS.A_PRENDRE_EN_CHARGE, acteur: client._id, date: now }], // creation entry
  });
}

/** Client: his interventions. Technician: his missions. Filters: statut + secteur. */
function list(user, { statut, secteur } = {}) {
  const filter = user.role === ROLES.CLIENT ? { client: user._id } : { technicien: user._id };
  if (statut) filter.statut = statut;
  if (secteur) filter.secteur = secteur;

  return Intervention.find(filter)
    .select('-notes -historique')             // the journal is only in the detail view
    .populate('site', 'nom adresse')
    .populate('secteur', 'code libelle actif')
    .populate('technicien', 'nom')
    .sort({ creeLe: -1 });
}

/** Detail + journal. Allowed for the author client and the assigned technician only. */
async function getDetail(user, id) {
  const intervention = await Intervention.findById(id).populate(DETAIL_POPULATE);
  if (!intervention) throw AppError.notFound('Intervention not found');
  assertParticipant(intervention, user);
  return intervention;
}

/** Adds a note (1-1000 chars) while the intervention is not closed. */
async function addNote(user, id, texte) {
  const intervention = await Intervention.findById(id).select('client technicien statut');
  if (!intervention) throw AppError.notFound('Intervention not found');
  assertParticipant(intervention, user);
  if (intervention.statut === STATUTS.TERMINEE) throw AppError.conflict('This intervention is closed');

  // atomic: the "not closed" condition is re-checked by MongoDB itself (no race with the closure)
  const updated = await Intervention.findOneAndUpdate(
    { _id: id, statut: { $ne: STATUTS.TERMINEE } },
    { $push: { notes: { texte, auteur: user._id, date: new Date() } } },
    { returnDocument: 'after', runValidators: true }
  );
  if (!updated) throw AppError.conflict('This intervention is closed');

  return updated.notes[updated.notes.length - 1];
}

module.exports = { create, list, getDetail, addNote };