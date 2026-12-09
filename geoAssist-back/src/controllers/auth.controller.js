const authService = require('../services/auth.service');

exports.login = async (req, res) => {
  const { email, motDePasse } = req.body;
  const session = await authService.login(email, motDePasse);
  res.status(200).json(session);
};

exports.me = async (req, res) => {
  res.status(200).json({ user: authService.getProfile(req.user) });
};