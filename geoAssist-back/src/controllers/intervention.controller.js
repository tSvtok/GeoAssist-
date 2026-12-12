const interventionService = require('../services/intervention.service');
const proximiteService = require('../services/proximite.service');

exports.create = async (req, res) => {
  const intervention = await interventionService.create(req.user, req.body);
  res.status(201).json(intervention);
};

exports.list = async (req, res) => {
  res.status(200).json(await interventionService.list(req.user, req.validated.query));
};

exports.carte = async (req, res) => {
  res.status(200).json(await interventionService.listForTechnicianMap());
};

exports.getDetail = async (req, res) => {
  res.status(200).json(await interventionService.getDetail(req.user, req.validated.params.id));
};

exports.addNote = async (req, res) => {
  const note = await interventionService.addNote(req.user, req.validated.params.id, req.body.texte);
  res.status(201).json(note);
};

exports.proches = async (req, res) => {
  const results = await proximiteService.findNearby(req.user, req.validated.query.rayon);
  res.status(200).json(results);
};

exports.priseEnCharge = async (req, res) => {
  const intervention = await interventionService.prendreEnCharge(req.user, req.validated.params.id, req.body.rayon);
  res.status(200).json(intervention);
};

exports.changerStatut = async (req, res) => {
  const intervention = await interventionService.changerStatut(req.user, req.validated.params.id, req.body.statut);
  res.status(200).json(intervention);
};