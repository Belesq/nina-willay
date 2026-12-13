import { limaDateStr } from '../engine/time.js';
export function distanceKm(a, b) {
  const R = 6371;
  const toRad = (d) => (d * Math.PI) / 180;
  const dLat = toRad(b.lat - a.lat);
  const dLon = toRad(b.lon - a.lon);
  const s = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(s));
}

export function nearest(point, items) {
  let best = null;
  for (const it of items) {
    const d = distanceKm(point, it);
    if (!best || d < best.d) best = { item: it, d };
  }
  return best;
}

// Lima calendar date (declarations are Lima wall time, whatever the viewer's timezone).
export const localDateStr = (d = new Date()) => limaDateStr(d);
