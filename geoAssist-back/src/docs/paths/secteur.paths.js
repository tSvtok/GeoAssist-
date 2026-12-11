const { ref, param, response, errors } = require('../helpers');

module.exports = {
  '/secteurs': {
    get: {
      tags: ['Secteurs'],
      summary: 'List secteurs',
      description: '**Role: CLIENT.** Use `?actif=true` to offer only the secteurs that can receive a new site or signalement.',
      parameters: [param('ActifQuery')],
      responses: {
        ...response('Secteurs sorted by code', { type: 'array', items: ref('Secteur') }),
        ...errors(400, 401, 403),
      },
    },
  },
};