const AppError = require('../utils/AppError');

// authorizeRoles(ROLES.CLIENT)  /  authorizeRoles(ROLES.CLIENT, ROLES.TECHNICIEN)
// must run AFTER auth.middleware
const authorizeRoles = (...roles) => (req, res, next) => {
  if (!req.user || !roles.includes(req.user.role)) {
    return next(AppError.forbidden('You do not have access to this resource'));
  }
  next();
};

module.exports = authorizeRoles;