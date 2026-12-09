const interventionService = require('../services/intervention.service');

exports.create = async (req, res) => {
  const intervention = await interventionService.create(req.user, req.body);
  res.status(201).json(intervention);
};

exports.list = async (req, res) => {
  res.status(200).json(await interventionService.list(req.user, req.validated.query));
};

exports.getDetail = async (req, res) => {
  res.status(200).json(await interventionService.getDetail(req.user, req.validated.params.id));
};

exports.addNote = async (req, res) => {
  const note = await interventionService.addNote(req.user, req.validated.params.id, req.body.texte);
  res.status(201).json(note);
};