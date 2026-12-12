const { ref, requestBody, response, errors } = require('../helpers');

module.exports = {
  '/auth/login': {
    post: {
      tags: ['Auth'],
      summary: 'Log in',
      description: 'Returns a JWT. The same message is returned for an unknown email and a wrong password.',
      security: [],
      requestBody: requestBody('LoginRequest'),
      responses: {
        ...response('Logged in', ref('LoginResponse')),
        ...errors(400, 401),
      },
    },
  },
  '/auth/me': {
    get: { 
      tags: ['Auth'],
      summary: 'Current user',
      description: 'Profile of the connected user (loaded from the database on every request).',
      responses: {
        ...response('Connected user', { type: 'object', properties: { user: ref('User') } }),
        ...errors(401),
      },
    },
  },
};