const Intervention = require('../models/Intervention.model');
const AppError = require('../utils/AppError');
const { STATUTS } = require('../constants/statuts');

const ACTIVE_STATUTS = [STATUTS.AFFECTEE, STATUTS.EN_COURS];

const hasActiveMission = (technicienId) =>
  Intervention.exists({ technicien: technicienId, statut: { $in: ACTIVE_STATUTS } });

//Technician declares un/ailability. An active mission is NOT interrupted by this
async function setDisponibilite(user, disponible) {
  user.disponible = disponible;
  return user.save();
}

//Position and its timestamp are always written together, the timestamp comes from the server.
async function updatePosition(user, location) {
  user.location = location;
  user.positionUpdatedAt = new Date();
  return user.save();
}

//ELIGIBILITY to search or to take a request : available + has a position + no active mission.

async function assertEligible(user) {
  if (!user.disponible) throw AppError.forbidden('You must declare yourself available');
  if (!user.location) throw AppError.forbidden('You must record your position first');
  if (await hasActiveMission(user._id)) throw AppError.forbidden('You already have an active mission');
}

module.exports = { setDisponibilite, updatePosition, assertEligible, hasActiveMission };