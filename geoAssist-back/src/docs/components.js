const ROLES = require('../constants/roles');
const { STATUTS, STATUT_API_MAP } = require('../constants/statuts');
const { ref } = require('./helpers');

const OBJECT_ID_EXAMPLE = '6571a3c2e4b0a1b2c3d4e5f6';
const dateTime = { type: 'string', format: 'date-time' };
const nullableDateTime = { type: 'string', format: 'date-time', nullable: true };
const nullableObjectId = { type: 'string', pattern: '^[a-f0-9]{24}$', nullable: true, example: OBJECT_ID_EXAMPLE };

// compact references to a user (populated)
const userRef = { type: 'object', properties: { _id: ref('ObjectId'), nom: { type: 'string' } } };
const nullableUserRef = { ...userRef, nullable: true };
const userRefWithRole = { type: 'object', properties: { _id: ref('ObjectId'), nom: { type: 'string' }, role: ref('Role') } };

const schemas = {
  /* ------------ primitives ------------ */
  ObjectId: { type: 'string', pattern: '^[a-f0-9]{24}$', example: OBJECT_ID_EXAMPLE, description: 'MongoDB identifier (24 hex characters)' },
  Error: { type: 'object', required: ['message'], properties: { message: { type: 'string', example: 'Human readable explanation' } } },
  Role: { type: 'string', enum: Object.values(ROLES) },
  Statut: {
    type: 'string',
    enum: Object.values(STATUTS),
    description: 'A_PRENDRE_EN_CHARGE -> AFFECTEE -> EN_COURS -> TERMINEE',
  },
  Point: {
    type: 'object',
    required: ['type', 'coordinates'],
    description: 'GeoJSON Point. **Coordinates are [longitude, latitude]** (not [lat, lng]).',
    properties: {
      type: { type: 'string', enum: ['Point'] },
      coordinates: {
        type: 'array',
        items: { type: 'number' },
        minItems: 2,
        maxItems: 2,
        description: '[longitude (-180..180), latitude (-90..90)]',
        example: [-7.5898, 33.5731],
      },
    },
  },

  /* ------------ entities ------------ */
  User: {
    type: 'object',
    description: 'The password hash is never returned. `disponible`, `location` and `positionUpdatedAt` only matter for technicians.',
    properties: {
      _id: ref('ObjectId'),
      nom: { type: 'string', example: 'Karim Technicien' },
      email: { type: 'string', format: 'email', example: 'tech1@geoassist.test' },
      role: ref('Role'),
      disponible: { type: 'boolean', example: true },
      location: ref('Point'),
      positionUpdatedAt: dateTime,
      createdAt: dateTime,
      updatedAt: dateTime,
    },
  },
  SecteurRef: {
    type: 'object',
    properties: { _id: ref('ObjectId'), code: { type: 'string', example: 'CASA-CENTRE' }, libelle: { type: 'string', example: 'Casablanca Centre' }, actif: { type: 'boolean' } },
  },
  Secteur: {
    type: 'object',
    description: '`geometry` comes from `src/data/secteurs.geojson`; it is null until real boundaries are supplied.',
    properties: {
      _id: ref('ObjectId'),
      code: { type: 'string', example: 'CASA-CENTRE', description: 'Unique, trimmed, upper-case' },
      libelle: { type: 'string', example: 'Casablanca Centre' },
      actif: { type: 'boolean' },
      geometry: {
        nullable: true,
        oneOf: [
          {
            type: 'object',
            required: ['type', 'coordinates'],
            properties: {
              type: { type: 'string', enum: ['Polygon'] },
              coordinates: { type: 'array', items: { type: 'array', items: { type: 'array', items: { type: 'number' } } } },
            },
          },
          {
            type: 'object',
            required: ['type', 'coordinates'],
            properties: {
              type: { type: 'string', enum: ['MultiPolygon'] },
              coordinates: { type: 'array', items: { type: 'array', items: { type: 'array', items: { type: 'array', items: { type: 'number' } } } } },
            },
          },
        ],
      },
      createdAt: dateTime,
      updatedAt: dateTime,
    },
  },
  Site: {
    type: 'object',
    properties: {
      _id: ref('ObjectId'),
      nom: { type: 'string', example: 'Siège Maarif' },
      adresse: { type: 'string', example: 'Bd Zerktouni, Maarif, Casablanca' },
      client: ref('ObjectId'),
      secteur: ref('ObjectId'),
      location: ref('Point'),
      createdAt: dateTime,
      updatedAt: dateTime,
    },
  },
  SiteListItem: {
    type: 'object',
    properties: {
      _id: ref('ObjectId'),
      nom: { type: 'string' },
      adresse: { type: 'string' },
      client: ref('ObjectId'),
      secteur: ref('SecteurRef'),
      location: ref('Point'),
      verrouille: { type: 'boolean', description: 'true once the site has at least one intervention: secteur and location are then frozen' },
      createdAt: dateTime,
      updatedAt: dateTime,
    },
  },
  Note: {
    type: 'object',
    properties: { _id: ref('ObjectId'), texte: { type: 'string', maxLength: 1000 }, auteur: ref('ObjectId'), date: dateTime },
  },
  NoteDetail: {
    type: 'object',
    properties: { _id: ref('ObjectId'), texte: { type: 'string' }, auteur: userRefWithRole, date: dateTime },
  },
  HistoriqueEntry: {
    type: 'object',
    properties: { statut: ref('Statut'), acteur: ref('ObjectId'), date: dateTime },
  },
  HistoriqueDetail: {
    type: 'object',
    properties: { statut: ref('Statut'), acteur: userRefWithRole, date: dateTime },
  },
  Intervention: {
    type: 'object',
    description: 'Raw intervention (references are plain ids).',
    properties: {
      _id: ref('ObjectId'),
      titre: { type: 'string', example: 'Climatisation en panne' },
      description: { type: 'string' },
      client: ref('ObjectId'),
      site: ref('ObjectId'),
      secteur: ref('ObjectId'),
      technicien: nullableObjectId,
      location: ref('Point'),
      statut: ref('Statut'),
      creeLe: dateTime,
      clotureLe: nullableDateTime,
      notes: { type: 'array', items: ref('Note') },
      historique: { type: 'array', items: ref('HistoriqueEntry') },
    },
  },
  InterventionListItem: {
    type: 'object',
    description: 'List view: references are populated, the journal (notes, historique) is NOT included.',
    properties: {
      _id: ref('ObjectId'),
      titre: { type: 'string' },
      description: { type: 'string' },
      client: ref('ObjectId'),
      site: { type: 'object', properties: { _id: ref('ObjectId'), nom: { type: 'string' }, adresse: { type: 'string' } } },
      secteur: ref('SecteurRef'),
      technicien: nullableUserRef,
      location: ref('Point'),
      statut: ref('Statut'),
      creeLe: dateTime,
      clotureLe: nullableDateTime,
    },
  },
  InterventionMapItem: {
    type: 'object',
    description: 'Minimal map marker data visible to technicians.',
    properties: {
      _id: ref('ObjectId'),
      titre: { type: 'string' },
      statut: ref('Statut'),
      location: ref('Point'),
    },
  },
  InterventionDetail: {
    type: 'object',
    description: 'Detail view with the full journal (notes and status history).',
    properties: {
      _id: ref('ObjectId'),
      titre: { type: 'string' },
      description: { type: 'string' },
      client: userRef,
      site: { type: 'object', properties: { _id: ref('ObjectId'), nom: { type: 'string' }, adresse: { type: 'string' }, location: ref('Point') } },
      secteur: ref('SecteurRef'),
      technicien: nullableUserRef,
      location: ref('Point'),
      statut: ref('Statut'),
      creeLe: dateTime,
      clotureLe: nullableDateTime,
      notes: { type: 'array', items: ref('NoteDetail') },
      historique: { type: 'array', items: ref('HistoriqueDetail') },
    },
  },
  ProcheResult: {
    type: 'object',
    description: 'Open request found near the technician (limited information).',
    properties: {
      _id: ref('ObjectId'),
      titre: { type: 'string', example: 'Climatisation en panne' },
      site: { type: 'string', description: 'Site name', example: 'Siège Maarif' },
      secteur: { type: 'object', properties: { code: { type: 'string' }, libelle: { type: 'string' } } },
      statut: ref('Statut'),
      distanceKm: { type: 'number', example: 4.48, description: 'Distance in km, rounded to 2 decimals' },
    },
  },
  StatSecteur: {
    type: 'object',
    properties: {
      secteur: ref('SecteurRef'),
      total: { type: 'integer', example: 3 },
      terminees: { type: 'integer', example: 2 },
      delaiMoyenMinutes: { type: 'number', nullable: true, example: 60, description: 'Average minutes from signalement to closure, closed interventions only. null when none is closed.' },
    },
  },
  LoginResponse: {
    type: 'object',
    properties: { token: { type: 'string', description: 'JWT (HS256) to send as `Authorization: Bearer <token>`' }, user: ref('User') },
  },

  /* ------------ requests ------------ */
  LoginRequest: {
    type: 'object',
    required: ['email', 'motDePasse'],
    properties: { email: { type: 'string', format: 'email', example: 'client1@geoassist.test' }, motDePasse: { type: 'string', example: 'Password123!' } },
  },
  SiteCreateRequest: {
    type: 'object',
    required: ['nom', 'adresse', 'secteur', 'location'],
    description: 'The owner is taken from the JWT. The secteur must exist and be active.',
    properties: {
      nom: { type: 'string', maxLength: 120 },
      adresse: { type: 'string', maxLength: 250 },
      secteur: ref('ObjectId'),
      location: ref('Point'),
    },
  },
  SiteUpdateRequest: {
    type: 'object',
    minProperties: 1,
    description: '`nom` and `adresse` are always editable. `secteur` and `location` are refused with 409 once the site has an intervention (re-sending the same value is accepted).',
    properties: {
      nom: { type: 'string', maxLength: 120 },
      adresse: { type: 'string', maxLength: 250 },
      secteur: ref('ObjectId'),
      location: ref('Point'),
    },
  },
  InterventionCreateRequest: {
    type: 'object',
    required: ['titre', 'description', 'site'],
    description: 'Status, client, secteur, location and dates are set by the server.',
    properties: {
      titre: { type: 'string', maxLength: 150, example: 'Climatisation en panne' },
      description: { type: 'string', maxLength: 2000, example: 'Ne démarre plus depuis ce matin' },
      site: ref('ObjectId'),
    },
  },
  NoteCreateRequest: {
    type: 'object',
    required: ['texte'],
    properties: { texte: { type: 'string', minLength: 1, maxLength: 1000, example: 'Merci de venir avec un kit de joints.' } },
  },
  PositionUpdateRequest: {
    type: 'object',
    required: ['location'],
    description: 'The timestamp is set by the server; any client value is ignored.',
    properties: { location: ref('Point') },
  },
  DisponibiliteUpdateRequest: {
    type: 'object',
    required: ['disponible'],
    properties: { disponible: { type: 'boolean', example: true, description: 'A real boolean (not "true" or 1)' } },
  },
  PriseEnChargeRequest: {
    type: 'object',
    required: ['rayon'],
    properties: { rayon: { type: 'number', minimum: 0.1, maximum: 50, example: 10, description: 'Search radius in km, re-checked by the server' } },
  },
  ChangerStatutRequest: {
    type: 'object',
    required: ['statut'],
    properties: { statut: { type: 'string', enum: Object.keys(STATUT_API_MAP), description: '`en_cours` (from AFFECTEE) or `terminee` (from EN_COURS)' } },
  },
};

const errorExample = (message) => ({ message });
const errorResponse = (description, message) => ({
  description,
  content: { 'application/json': { schema: ref('Error'), example: errorExample(message) } },
});

const responses = {
  BadRequest: errorResponse('Invalid input (validation failed, malformed id, invalid secteur...)', '"rayon" must be less than or equal to 50'),
  Unauthorized: errorResponse('Missing, invalid or expired token, or wrong credentials', 'Authentication required'),
  Forbidden: errorResponse('Wrong role, resource owned by someone else, or technician not eligible', 'You do not have access to this resource'),
  NotFound: errorResponse('Resource not found', 'Intervention not found'),
  Conflict: errorResponse('The request conflicts with the current state (taken, closed, frozen, invalid transition)', 'This intervention has already been taken'),
};

const parameters = {
  IdPath: { name: 'id', in: 'path', required: true, schema: ref('ObjectId'), description: 'Resource id' },
  ActifQuery: { name: 'actif', in: 'query', schema: { type: 'boolean' }, description: 'Keep only active (true) or inactive (false) secteurs' },
  StatutQuery: { name: 'statut', in: 'query', schema: ref('Statut'), description: 'Filter by status (case-insensitive)' },
  SecteurQuery: { name: 'secteur', in: 'query', schema: ref('ObjectId'), description: 'Filter by secteur id (combines with `statut`)' },
  RayonQuery: { name: 'rayon', in: 'query', required: true, schema: { type: 'number', minimum: 0.1, maximum: 50 }, description: 'Search radius in km (0.1 to 50)', example: 10 },
  DebutQuery: { name: 'debut', in: 'query', required: true, schema: { type: 'string' }, description: 'Start of the signalement period (YYYY-MM-DD or ISO date-time)', example: '2026-01-01' },
  FinQuery: { name: 'fin', in: 'query', required: true, schema: { type: 'string' }, description: 'End of the period. A plain date (YYYY-MM-DD) includes the whole day. Must not be before `debut`.', example: '2026-12-31' },
};

module.exports = {
  schemas,
  responses,
  parameters,
  securitySchemes: { bearerAuth: { type: 'http', scheme: 'bearer', bearerFormat: 'JWT' } },
};