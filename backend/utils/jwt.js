const jwt = require('jsonwebtoken');
const env = require('../config/env');

function signToken(payload, rememberMe = false) {
  return jwt.sign(payload, env.jwt.secret, {
    expiresIn: rememberMe ? env.jwt.rememberExpiresIn : env.jwt.expiresIn,
  });
}

function verifyToken(token) {
  return jwt.verify(token, env.jwt.secret);
}

module.exports = {
  signToken,
  verifyToken,
};
