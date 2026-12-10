/**
 * Geo helper used by the prise en charge (a FILTER inside an atomic update,
 * where $geoNear cannot be used). Coordinates are GeoJSON order: [longitude, latitude].
 * 6378.1 km is the earth radius MongoDB documents for $centerSphere.
 */
const EARTH_RADIUS_KM = 6378.1;

/** Query condition: "location is within `radiusKm` of `coordinates`" (uses the 2dsphere index). */
const geoWithinRadius = (coordinates, radiusKm) => ({
  $geoWithin: { $centerSphere: [coordinates, radiusKm / EARTH_RADIUS_KM] },
});

module.exports = { EARTH_RADIUS_KM, geoWithinRadius };