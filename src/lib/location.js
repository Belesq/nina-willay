import { distanceKm, nearest } from './geo.js';

// Optional "Use my location". The position is rounded to 2 decimals (~1 km) before anything uses it, kept only in
// memory (React state) and never stored. Only "inside/outside pilot area" is written to the audit log.
export const PILOT_BBOX = { west: -72.4, south: -13.6, east: -71.7, north: -13.1 };
export const NEARBY_HOTSPOT_KM = 10;

export const round2 = (x) => Math.round(x * 100) / 100;

export const roundPosition = ({ latitude, longitude }) => ({ lat: round2(latitude), lon: round2(longitude) });

export const insidePilot = ({ lat, lon }, b = PILOT_BBOX) => lat >= b.south && lat <= b.north && lon >= b.west && lon <= b.east;

/** Nearest pilot community: { community, km } or null. */
export function nearestCommunity(point, communities) {
  const n = nearest(point, communities);
  return n ? { community: n.item, km: n.d } : null;
}

/** Hotspots within `km` of the point, nearest first, each with its distance. */
export function hotspotsNear(point, hotspots, km = NEARBY_HOTSPOT_KM) {
  return hotspots
    .map((h) => ({ hotspot: h, km: distanceKm(point, h) }))
    .filter((x) => x.km <= km)
    .sort((a, b) => a.km - b.km);
}
