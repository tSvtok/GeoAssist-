const siteService = require('../services/site.service');

exports.list = async (req, res) => {
  res.status(200).json(await siteService.listForClient(req.user._id));
};

exports.create = async (req, res) => {
  const site = await siteService.create(req.user._id, req.body);
  res.status(201).json(site);
};

exports.update = async (req, res) => {
  const site = await siteService.update(req.user._id, req.validated.params.id, req.body);
  res.status(200).json(site);
};