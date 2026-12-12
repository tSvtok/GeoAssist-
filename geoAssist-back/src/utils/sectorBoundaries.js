const fs = require('fs');
const path = require('path');

const FILE = path.join(__dirname, '../data/secteurs.geojson');
const document = JSON.parse(fs.readFileSync(FILE, 'utf8'));
const REQUIRED_CODES = ['CASA-CENTRE', 'CASA-NORD', 'CASA-SUD'];

function isPosition(position) {
  return Array.isArray(position)
    && position.length >= 2
    && Number.isFinite(position[0])
    && Number.isFinite(position[1])
    && position[0] >= -180
    && position[0] <= 180
    && position[1] >= -90
    && position[1] <= 90;
}

function validateRing(ring, code) {
  if (!Array.isArray(ring) || ring.length < 4 || !ring.every(isPosition)) {
    throw new Error(`Invalid GeoJSON boundary ring for secteur ${code}`);
  }
  const first = ring[0];
  const last = ring[ring.length - 1];
  if (first[0] !== last[0] || first[1] !== last[1]) {
    throw new Error(`GeoJSON boundary ring for secteur ${code} must be closed`);
  }
}

function validateGeometry(geometry, code) {
  if (geometry === null) return;
  if (!geometry || !['Polygon', 'MultiPolygon'].includes(geometry.type)) {
    throw new Error(`Unsupported GeoJSON geometry for secteur ${code}`);
  }

  const polygons = geometry.type === 'Polygon' ? [geometry.coordinates] : geometry.coordinates;
  if (!Array.isArray(polygons) || polygons.length === 0) {
    throw new Error(`Empty GeoJSON boundary for secteur ${code}`);
  }
  for (const polygon of polygons) {
    if (!Array.isArray(polygon) || polygon.length === 0) {
      throw new Error(`Empty GeoJSON polygon for secteur ${code}`);
    }
    polygon.forEach((ring) => validateRing(ring, code));
  }
}

if (document.type !== 'FeatureCollection' || !Array.isArray(document.features)) {
  throw new Error('Sector boundaries must be a GeoJSON FeatureCollection');
}

const boundaries = new Map();
for (const feature of document.features) {
  const code = feature?.properties?.code;
  if (feature?.type !== 'Feature' || typeof code !== 'string' || boundaries.has(code)) {
    throw new Error('Each sector boundary must be a Feature with a unique properties.code');
  }
  validateGeometry(feature.geometry, code);
  boundaries.set(code, feature.geometry);
}
for (const code of REQUIRED_CODES) {
  if (!boundaries.has(code)) throw new Error(`Missing GeoJSON boundary feature for secteur ${code}`);
}

function pointOnSegment(point, start, end) {
  const [x, y] = point;
  const [x1, y1] = start;
  const [x2, y2] = end;
  const cross = (x - x1) * (y2 - y1) - (y - y1) * (x2 - x1);
  if (Math.abs(cross) > 1e-10) return false;
  return x >= Math.min(x1, x2) - 1e-10
    && x <= Math.max(x1, x2) + 1e-10
    && y >= Math.min(y1, y2) - 1e-10
    && y <= Math.max(y1, y2) + 1e-10;
}

function pointInRing(point, ring) {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i, i += 1) {
    const current = ring[i];
    const previous = ring[j];
    if (pointOnSegment(point, previous, current)) return true;

    const crosses = (current[1] > point[1]) !== (previous[1] > point[1]);
    if (crosses) {
      const intersectionX = ((previous[0] - current[0]) * (point[1] - current[1]))
        / (previous[1] - current[1]) + current[0];
      if (point[0] < intersectionX) inside = !inside;
    }
  }
  return inside;
}

function pointInPolygon(point, rings) {
  return pointInRing(point, rings[0])
    && !rings.slice(1).some((hole) => pointInRing(point, hole));
}

function pointInGeometry(point, geometry) {
  if (!isPosition(point) || !geometry) return false;
  const polygons = geometry.type === 'Polygon' ? [geometry.coordinates] : geometry.coordinates;
  return polygons.some((polygon) => pointInPolygon(point, polygon));
}

function getBoundary(code) {
  return boundaries.get(code) ?? null;
}

function hasBoundaryFeature(code) {
  return boundaries.has(code);
}

module.exports = { getBoundary, hasBoundaryFeature, pointInGeometry };
