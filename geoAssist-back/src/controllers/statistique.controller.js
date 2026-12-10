const statistiqueService = require('../services/statistique.service');

exports.parSecteur = async (req, res) => {
  res.status(200)
  .json(await statistiqueService.parSecteur(req.user, req.validated.query));
};