const technicienService = require('../services/technicien.service');

exports.updatePosition = async (req, res) => {
  const user = await technicienService.updatePosition(req.user, req.body.location);
  res.status(200).json(user);
};

exports.setDisponibilite = async (req, res) => {
  const user = await technicienService.setDisponibilite(req.user, req.body.disponible);
  res.status(200).json(user);
};