const { ref, param, requestBody, response, errors } = require('../helpers');

module.exports = {
  '/interventions': {
    get: {
      tags: ['Interventions'],
      summary: 'My interventions / my missions',
      description: 'A **client** gets the interventions he reported. A **technician** gets the missions assigned to him. Filters combine. Newest first, journal not included.',
      parameters: [param('StatutQuery'), param('SecteurQuery')],
      responses: {
        ...response('Interventions', { type: 'array', items: ref('InterventionListItem') }),
        ...errors(400, 401),
      },
    },
    post: {
      tags: ['Interventions'],
      summary: 'Report a breakdown (signalement)',
      description:
        '**Role: CLIENT.** On one of **his** sites (another client\'s site returns 403) whose secteur is **active** (400 otherwise). ' +
        'The server sets status `A_PRENDRE_EN_CHARGE`, copies the site position and secteur, and writes the first history entry. ' +
        'The site becomes locked.',
      requestBody: requestBody('InterventionCreateRequest'),
      responses: {
        ...response('Intervention created', ref('Intervention'), '201'),
        ...errors(400, 401, 403, 404),
      },
    },
  },
  '/interventions/proches': {
    get: {
      tags: ['Proximity'],
      summary: 'Open requests near me',
      description:
        '**Role: TECHNICIEN.** A recorded position is required. Availability and active mission are checked when accepting, not when listing. ' +
        'Uses a `$geoNear` aggregation (first stage, `2dsphere` index) from the technician\'s **last recorded position**. ' +
        'Only `A_PRENDRE_EN_CHARGE` requests, sorted by distance, **5 results maximum**.',
      parameters: [param('RayonQuery')],
      responses: {
        ...response('Closest open requests (empty array if none)', { type: 'array', items: ref('ProcheResult') }),
        ...errors(400, 401, 403),
      },
    },
  },
  '/interventions/carte': {
    get: {
      tags: ['Interventions'],
      summary: 'Intervention markers for technician map',
      description: '**Role: TECHNICIEN.** Returns only IDs, titles, statuses and locations for map markers; no client details or journal.',
      responses: {
        ...response('Intervention map markers', { type: 'array', items: ref('InterventionMapItem') }),
        ...errors(401, 403),
      },
    },
  },
  '/interventions/{id}': {
    get: {
      tags: ['Interventions'],
      summary: 'Intervention detail and journal',
      description: 'Allowed for the **client who reported it** and the **assigned technician** only (403 otherwise). Still readable after closure.',
      parameters: [param('IdPath')],
      responses: {
        ...response('Detail with notes and status history', ref('InterventionDetail')),
        ...errors(400, 401, 403, 404),
      },
    },
  },
  '/interventions/{id}/prise-en-charge': {
    patch: {
      tags: ['Proximity'],
      summary: 'Take an open request',
      description:
        '**Role: TECHNICIEN, eligible.** The server re-checks eligibility, status and radius, then writes status `AFFECTEE`, the technician and the history entry in **one atomic update**: ' +
        'when several technicians act at the same time exactly one succeeds, the others get **409**. 409 also when the request is outside the radius.',
      parameters: [param('IdPath')],
      requestBody: requestBody('PriseEnChargeRequest'),
      responses: {
        ...response('Request taken', ref('InterventionDetail')),
        ...errors(400, 401, 403, 404, 409),
      },
    },
  },
  '/interventions/{id}/statut': {
    patch: {
      tags: ['Interventions'],
      summary: 'Start or close a mission',
      description:
        '**Role: TECHNICIEN (assigned only).** `en_cours` is allowed from `AFFECTEE`, `terminee` only from `EN_COURS`. Any other transition returns **409**. ' +
        'Closing stores `clotureLe` and frees the technician.',
      parameters: [param('IdPath')],
      requestBody: requestBody('ChangerStatutRequest'),
      responses: {
        ...response('Status updated', ref('InterventionDetail')),
        ...errors(400, 401, 403, 404, 409),
      },
    },
  },
  '/interventions/{id}/notes': {
    post: {
      tags: ['Interventions'],
      summary: 'Add a note to the journal',
      description:
        'Allowed for the **client who reported it** and the **assigned technician**. 1 to 1000 characters. Refused with **409** once the intervention is `TERMINEE`. ' +
        'Author and date are set by the server.',
      parameters: [param('IdPath')],
      requestBody: requestBody('NoteCreateRequest'),
      responses: {
        ...response('Note added', ref('Note'), '201'),
        ...errors(400, 401, 403, 404, 409),
      },
    },
  },
};