# GeoAssist

Web app to locate technical interventions and let nearby technicians take them on.

- `geoAssist-back/`  Node.js + Express + Mongoose REST API
- `geoAssist-front/` React + React Router + Leaflet

## Quick start
```bash
# 1. MongoDB must be running locally (or set MONGO_URI to an Atlas URI)

# 2. Back-end
cd geoAssist-back
npm install
cp .env.example .env     # then edit JWT_SECRET
npm run seed             # (to be implemented)
npm run dev              # http://localhost:5000/api/health

# 3. Front-end
cd ../geoAssist-front
npm install
cp .env.example .env
npm run dev              # http://localhost:5173
```
