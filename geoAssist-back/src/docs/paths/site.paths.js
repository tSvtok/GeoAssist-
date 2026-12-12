const { ref, param, requestBody, response, errors } = require('../helpers');

module.exports = {
  '/sites': {
    get: {
      tags: ['Sites'],
      summary: 'My sites',
      description: '**Role: CLIENT.** Only the connected client\'s sites. `verrouille` tells the UI whether secteur and position are frozen.',
      responses: {
        ...response('Sites sorted by name', { type: 'array', items: ref('SiteListItem') }),
        ...errors(401, 403),
      },
    },
    post: {
      tags: ['Sites'],
      summary: 'Create a site',
      description: '**Role: CLIENT.** The owner comes from the JWT. Rejects an unknown or inactive secteur and an invalid GeoJSON point (400). If the selected secteur has a geometry in `secteurs.geojson`, the location must be inside that boundary.',
      requestBody: requestBody('SiteCreateRequest', {
        nom: 'Annexe Anfa',
        adresse: 'Bd d\'Anfa, Casablanca',
        secteur: '6571a3c2e4b0a1b2c3d4e5f6',
        location: { type: 'Point', coordinates: [-7.63, 33.59] },
      }),
      responses: {
        ...response('Site created', ref('Site'), '201'),
        ...errors(400, 401, 403),
      },
    },
  },
  '/sites/{id}': {
    patch: {
      tags: ['Sites'],
      summary: 'Update a site',
      description:
        '**Role: CLIENT (owner only).** `nom` and `adresse` can always change. Changing `secteur` or `location` returns **409** once the site has an intervention. ' +
        'When a sector boundary is present, the resulting location must fall inside the resulting sector. Another client\'s site returns 403.',
      parameters: [param('IdPath')],
      requestBody: requestBody('SiteUpdateRequest'),
      responses: {
        ...response('Site updated', ref('Site')),
        ...errors(400, 401, 403, 404, 409),
      },
    },
  },
};