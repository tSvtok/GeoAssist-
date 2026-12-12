# GeoAssist

Web app to locate technical interventions and let nearby technicians take them on.

- `geoAssist-back/`  Node.js + Express + Mongoose REST API
- `geoAssist-front/` React + React Router + Leaflet

## Quick start (Docker, nothing else to install)

Requirement: [Docker Desktop](https://www.docker.com/products/docker-desktop/) (Windows / macOS) or Docker Engine + Compose (Linux).

```bash
docker compose up --build
```

| Service  | URL                              |
|----------|----------------------------------|
| Front    | http://localhost:5173            |
| API      | http://localhost:5000/api/health |
| MongoDB  | mongodb://localhost:27017        |

## Sector boundaries

`geoAssist-back/src/data/secteurs.geojson` is the source for sector map boundaries. Regenerate it with `cd geoAssist-back && npm run generate:secteurs`; this downloads the configured arrondissement/commune boundaries and writes one merged `Polygon` or `MultiPolygon` per sector. Coordinates use GeoJSON order `[longitude, latitude]`, and each polygon ring must be closed. Source attribution is kept in each feature's properties. A `null` geometry intentionally disables map and API point-in-sector checks for that sector until a real boundary is generated.

Useful commands:
```bash
docker compose up -d                       # run in background
docker compose logs -f back                # follow API logs
docker compose exec back npm run seed      # load the initial dataset
docker compose exec back npm test          # run unit tests
docker compose exec back npm install <pkg> # add a back-end dependency
docker compose down                        # stop (data is kept)
docker compose down -v                     # stop and delete the database
```
