const AppError = require('../utils/AppError');
const { verifyToken } = require('../utils/jwt');
const User = require('../models/User.model');

/**
 * Requires "Authorization: Bearer <jwt>".
 * Loads the user from the DB, so a deleted account or a changed role
 * is taken into account immediately. Sets req.user.
 */
module.exports = async (req, res, next) => {
  const header = req.headers.authorization || '';
  const [scheme, token] = header.split(' ');

  if (scheme !== 'Bearer' || !token) {
    throw AppError.unauthorized('Authentication required');
  }

  let payload;
  try {
    payload = verifyToken(token);
  } catch (err) {
    throw AppError.unauthorized(
      err.name === 'TokenExpiredError' ? 'Session expired, please log in again' : 'Invalid token'
    );
  }

  const user = await User.findById(payload.sub);
  if (!user) throw AppError.unauthorized('Account no longer exists');

  req.user = user;
  next();
};