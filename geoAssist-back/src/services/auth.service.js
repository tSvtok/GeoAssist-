const User = require('../models/User.model');
const AppError = require('../utils/AppError');
const { signToken } = require('../utils/jwt');

const INVALID_CREDENTIALS = 'Invalid email or password';

async function login(email, motDePasse) {
  const user = await User.findOne({ email: email.trim().toLowerCase() }).select('+motDePasse');

  // same message for unknown email and wrong password (no account enumeration)
  if (!user || !(await user.comparePassword(motDePasse))) {
    throw AppError.unauthorized(INVALID_CREDENTIALS);
  }

  return { token: signToken(user), user: user.toJSON() };
}

// req.user is already loaded by auth.middleware (without the password)
const getProfile = (user) => user.toJSON();

module.exports = { login, getProfile };