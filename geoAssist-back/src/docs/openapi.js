const { version } = require('../../package.json');
const components = require('./components');

const description = `
REST API of **GeoAssist**: clients report breakdowns on their sites, technicians find and take the closest open requests.

## Quick start
1. Call **POST /auth/login** with a seed account (password for all: \`Password123!\`).
2. Copy the \`token\`, click **Authorize** and paste it.
3. Try the endpoints allowed for your role.

| Account | Role | Notes |
|---|---|---|
| client1@geoassist.test | CLIENT | owns 4 sites |
| client2@geoassist.test | CLIENT | owns 4 sites |
| tech1@geoassist.test | TECHNICIEN | available, positioned, free: use it for the proximity search |
| tech2@geoassist.test | TECHNICIEN | busy (mission EN_COURS) |
| tech3@geoassist.test | TECHNICIEN | unavailable, mission AFFECTEE |

## Conventions
- **GeoJSON**: \`{ "type": "Point", "coordinates": [longitude, latitude] }\`.
- **Errors** always look like \`{ "message": "..." }\`.

| Code | Meaning |
|---|---|
| 400 | Invalid input |
| 401 | Not authenticated |
| 403 | Wrong role, not the owner, or technician not eligible |
| 404 | Resource not found |
| 409 | Conflict with the current state |
`;

module.exports = {
  openapi: '3.0.3',
  info: { title: 'GeoAssist API', version, description },
  servers: [{ url: '/api', description: 'Current server' }],
  tags: [
    { name: 'Auth', description: 'Login and current user' },
    { name: 'Secteurs', description: 'Intervention sectors' },
    { name: 'Sites', description: 'Client sites (CLIENT)' },
    { name: 'Interventions', description: 'Signalements, journal, notes and status' },
    { name: 'Proximity', description: 'Geospatial search and prise en charge (TECHNICIEN)' },
    { name: 'Technician', description: 'Availability and position (TECHNICIEN)' },
    { name: 'Statistics', description: 'Indicators per secteur (CLIENT)' },
  ],
  security: [{ bearerAuth: [] }], // every operation is protected unless it sets `security: []`
  paths: {
    ...require('./paths/auth.paths'),
    ...require('./paths/secteur.paths'),
    ...require('./paths/site.paths'),
    ...require('./paths/technicien.paths'),
    ...require('./paths/intervention.paths'),
    ...require('./paths/statistique.paths'),
  },
  components,
};