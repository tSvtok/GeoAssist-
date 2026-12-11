const { ref, requestBody, response, errors } = require('../helpers');

module.exports = {
  '/techniciens/me/disponibilite': {
    patch: {
      tags: ['Technician'],
      summary: 'Declare availability',
      description: '**Role: TECHNICIEN.** Technicians start unavailable. Becoming unavailable does **not** interrupt a mission already taken.',
      requestBody: requestBody('DisponibiliteUpdateRequest'),
      responses: {
        ...response('Updated technician', ref('User')),
        ...errors(400, 401, 403),
      },
    },
  },
  '/techniciens/me/position': {
    patch: {
      tags: ['Technician'],
      summary: 'Record my position',
      description: '**Role: TECHNICIEN.** Stores the GeoJSON point and a **server** timestamp together. The proximity search always starts from this stored position.',
      requestBody: requestBody('PositionUpdateRequest', { location: { type: 'Point', coordinates: [-7.5898, 33.5731] } }),
      responses: {
        ...response('Updated technician', ref('User')),
        ...errors(400, 401, 403),
      },
    },
  },
};