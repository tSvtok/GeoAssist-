const secteurService = require('../services/secteur.service');

exports.list = async (req, res) => {
  const secteurs = await secteurService.list(req.validated.query);
  res.status(200).json(secteurs);
};