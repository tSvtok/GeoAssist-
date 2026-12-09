const jwt = require('jsonwebtoken');
const { jwtSecret, jwtExpiresIn } = require('../config/env');

const ALGORITHM = 'HS256';

const signToken = (user) =>
  jwt.sign({ sub: String(user._id), role: user.role }, jwtSecret, {
    algorithm: ALGORITHM,
    expiresIn: jwtExpiresIn,
  });

// throws JsonWebTokenError / TokenExpiredError if invalid
const verifyToken = (token) => jwt.verify(token, jwtSecret, { algorithms: [ALGORITHM] });

module.exports = { signToken, verifyToken };