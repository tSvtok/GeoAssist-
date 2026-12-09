/**
 * Pure data builder (no DB access): returns the documents to insert.
 * Kept separate from seed.js so it can be validated and unit-tested offline.
 *
 * Reference point = technicien1 (Casablanca centre). Distances from it:
 *   Maarif 4.5 km | Ain Sebaa 6.1 | Ain Diab 8.0 | Bouskoura 14.8 | Mohammedia 22.9 | Berrechid 34.3 | Settat 63.7
 */
const { Types } = require('mongoose');
const ROLES = require('../constants/roles');
const { STATUTS } = require('../constants/statuts');

const PASSWORD = 'Password123!';
const id = () => new Types.ObjectId();
const point = (lng, lat) => ({ type: 'Point', coordinates: [lng, lat] }); // [longitude, latitude]
const minutes = (date, n) => new Date(date.getTime() + n * 60 * 1000);
const daysAgo = (n, now) => new Date(now.getTime() - n * 24 * 60 * 60 * 1000);

function buildSeedData(now = new Date()) {
  /* ---------------- Secteurs (3, one inactive) ---------------- */
  const centre = { _id: id(), code: 'CASA-CENTRE', libelle: 'Casablanca Centre', actif: true };
  const nord = { _id: id(), code: 'CASA-NORD', libelle: 'Casablanca Nord / Mohammedia', actif: true };
  const sud = { _id: id(), code: 'CASA-SUD', libelle: 'Casablanca Sud (désactivé)', actif: false };
  const secteurs = [centre, nord, sud];

  /* ---------------- Users ---------------- */
  const client1 = { _id: id(), nom: 'Atlas Industrie', email: 'client1@geoassist.test', motDePasse: PASSWORD, role: ROLES.CLIENT };
  const client2 = { _id: id(), nom: 'Sahara Logistique', email: 'client2@geoassist.test', motDePasse: PASSWORD, role: ROLES.CLIENT };

  // tech1: available, has a position, NO active mission -> the one to use for searching
  const tech1 = {
    _id: id(), nom: 'Karim Technicien', email: 'tech1@geoassist.test', motDePasse: PASSWORD, role: ROLES.TECHNICIEN,
    disponible: true, location: point(-7.5898, 33.5731), positionUpdatedAt: now,
  };
  // tech2: busy (mission EN_COURS) -> cannot search / take a new one
  const tech2 = {
    _id: id(), nom: 'Salma Technicienne', email: 'tech2@geoassist.test', motDePasse: PASSWORD, role: ROLES.TECHNICIEN,
    disponible: true, location: point(-7.6741, 33.59), positionUpdatedAt: now,
  };
  // tech3: unavailable but keeps a mission already taken (AFFECTEE)
  const tech3 = {
    _id: id(), nom: 'Omar Technicien', email: 'tech3@geoassist.test', motDePasse: PASSWORD, role: ROLES.TECHNICIEN,
    disponible: false, location: point(-7.539, 33.608), positionUpdatedAt: now,
  };
  const users = [client1, client2, tech1, tech2, tech3];

  /* ---------------- Sites (8) ---------------- */
  const mk = (nom, adresse, client, secteur, lng, lat) => ({
    _id: id(), nom, adresse, client: client._id, secteur: secteur._id, location: point(lng, lat),
  });
  const A1 = mk('Siège Maarif', 'Bd Zerktouni, Maarif, Casablanca', client1, centre, -7.6361, 33.5847);
  const A2 = mk('Entrepôt Ain Sebaa', 'Zone industrielle, Ain Sebaa', client1, nord, -7.539, 33.608);
  const A3 = mk('Usine Bouskoura', 'Route de Bouskoura', client1, sud, -7.65, 33.45);
  const A4 = mk('Annexe Hay Hassani', 'Hay Hassani, Casablanca', client1, centre, -7.661, 33.556); // no signalement: still editable
  const B1 = mk('Boutique Ain Diab', 'Bd de la Corniche, Ain Diab', client2, centre, -7.6741, 33.59);
  const B2 = mk('Dépôt Mohammedia', 'Zone portuaire, Mohammedia', client2, nord, -7.383, 33.6861);
  const B3 = mk('Plateforme Berrechid', 'Zone logistique, Berrechid', client2, sud, -7.587, 33.265);
  const B4 = mk('Centre Settat', 'Avenue Hassan II, Settat', client2, sud, -7.62, 33.001); // too far for a 50 km radius
  const sites = [A1, A2, A3, A4, B1, B2, B3, B4];

  /* ---------------- Interventions (11) ---------------- */
  const hist = (statut, acteur, date) => ({ statut, acteur: acteur._id, date });

  // builds an intervention with a consistent history for its final status
  const mkInter = ({ titre, description, site, client, statut, technicien, creeLe, durationMin, notes = [] }) => {
    const historique = [hist(STATUTS.A_PRENDRE_EN_CHARGE, client, creeLe)];
    let clotureLe = null;
    if (statut !== STATUTS.A_PRENDRE_EN_CHARGE) historique.push(hist(STATUTS.AFFECTEE, technicien, minutes(creeLe, 5)));
    if (statut === STATUTS.EN_COURS || statut === STATUTS.TERMINEE) historique.push(hist(STATUTS.EN_COURS, technicien, minutes(creeLe, 10)));
    if (statut === STATUTS.TERMINEE) {
      clotureLe = minutes(creeLe, durationMin);
      historique.push(hist(STATUTS.TERMINEE, technicien, clotureLe));
    }
    return {
      _id: id(), titre, description, client: client._id, site: site._id, secteur: site.secteur,
      technicien: technicien ? technicien._id : null,
      location: site.location, // COPY of the site position (needed by $geoNear)
      statut, creeLe, clotureLe, historique,
      notes: notes.map((n) => ({ texte: n.texte, auteur: n.auteur._id, date: n.date })),
    };
  };

  const OPEN = STATUTS.A_PRENDRE_EN_CHARGE;
  const h = (n) => new Date(now.getTime() - n * 60 * 60 * 1000); // n hours ago

  const interventions = [
    // ---- 6 open requests within 50 km of tech1 (sorted: 4.5, 6.1, 8.0, 14.8, 22.9, 34.3 km) ----
    mkInter({ titre: 'Climatisation en panne', description: 'La climatisation de la salle serveur ne démarre plus.', site: A1, client: client1, statut: OPEN, creeLe: h(3) }),
    mkInter({ titre: 'Convoyeur bloqué', description: 'Le convoyeur principal est bloqué depuis ce matin.', site: A2, client: client1, statut: OPEN, creeLe: h(5) }),
    mkInter({ titre: 'Caisse enregistreuse HS', description: 'La caisse 2 ne répond plus.', site: B1, client: client2, statut: OPEN, creeLe: h(6) }),
    mkInter({ titre: 'Compresseur défectueux', description: 'Bruit anormal et perte de pression.', site: A3, client: client1, statut: OPEN, creeLe: h(8) }),
    mkInter({ titre: 'Groupe frigorifique en alarme', description: 'Alarme température sur la chambre froide.', site: B2, client: client2, statut: OPEN, creeLe: h(10) }),
    mkInter({ titre: 'Chariot élévateur immobilisé', description: 'Le chariot ne démarre plus.', site: B3, client: client2, statut: OPEN, creeLe: h(12) }),
    // ---- open but 63.7 km away: excluded by any radius <= 50 km ----
    mkInter({ titre: 'Panne onduleur', description: 'Onduleur principal hors service.', site: B4, client: client2, statut: OPEN, creeLe: h(14) }),

    // ---- already taken: must NEVER appear in a proximity search ----
    mkInter({
      titre: 'Fuite sur circuit hydraulique', description: 'Fuite constatée sous la presse n°3.',
      site: A2, client: client1, statut: STATUTS.AFFECTEE, technicien: tech3, creeLe: h(20),
      notes: [{ texte: 'Merci de venir avec un kit de joints.', auteur: client1, date: h(19) }],
    }),
    mkInter({
      titre: 'Éclairage défaillant', description: 'Plusieurs néons éteints dans le magasin.',
      site: B1, client: client2, statut: STATUTS.EN_COURS, technicien: tech2, creeLe: h(26),
      notes: [{ texte: 'Arrivée sur site, diagnostic en cours.', auteur: tech2, date: h(25) }],
    }),

    // ---- 2 closed interventions of client1 in CASA-CENTRE: 30 min and 90 min -> avg 60 min ----
    // together with the open "Climatisation en panne" => CASA-CENTRE: total 3, terminees 2, moyenne 60
    mkInter({
      titre: 'Imprimante réseau en panne', description: 'Imprimante du 2e étage inaccessible.',
      site: A1, client: client1, statut: STATUTS.TERMINEE, technicien: tech1, creeLe: daysAgo(5, now), durationMin: 30,
      notes: [{ texte: 'Câble réseau remplacé.', auteur: tech1, date: minutes(daysAgo(5, now), 25) }],
    }),
    mkInter({
      titre: 'Portail automatique bloqué', description: 'Le portail ne s’ouvre plus.',
      site: A1, client: client1, statut: STATUTS.TERMINEE, technicien: tech1, creeLe: daysAgo(12, now), durationMin: 90,
    }),
  ];

  return { secteurs, users, sites, interventions, password: PASSWORD };
}

module.exports = { buildSeedData, PASSWORD };