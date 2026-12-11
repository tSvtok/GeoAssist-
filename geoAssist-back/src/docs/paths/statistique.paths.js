const { ref, param, response, errors } = require('../helpers');

module.exports = {
  '/statistiques/secteurs': {
    get: {
      tags: ['Statistics'],
      summary: 'My indicators per secteur',
      description:
        '**Role: CLIENT.** MongoDB aggregation (`$match`, `$group`, `$avg`, `$project`) on the connected client\'s interventions created in the period. ' +
        'Per secteur: total, closed count and average minutes from signalement to closure (`null` if nothing is closed). Inactive secteurs are included when they have interventions in the period.',
      parameters: [param('DebutQuery'), param('FinQuery')],
      responses: {
        ...response('One row per secteur, sorted by code', { type: 'array', items: ref('StatSecteur') }),
        ...errors(400, 401, 403),
      },
    },
  },
};