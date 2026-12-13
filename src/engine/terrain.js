// Point context for a tapped location (Stage C). Pure functions; sources in docs/SOURCES.md.
import { fosbergEmc } from './indices.js';

export const SPACING_M = 90; // Open-Meteo elevation uses a 90 m DEM (Copernicus GLO-90)

/** 3×3 sample points around (lat, lon), row by row from north-west to south-east. */
export function grid3x3(lat, lon, spacing = SPACING_M) {
  const dLat = spacing / 111320;
  const dLon = spacing / (111320 * Math.cos((lat * Math.PI) / 180));
  const pts = [];
  for (const r of [1, 0, -1]) for (const c of [-1, 0, 1]) pts.push({ lat: lat + r * dLat, lon: lon + c * dLon });
  return pts;
}

/**
 * Slope in degrees from a 3×3 elevation window (Horn 1981), cells a..i row by row from the north-west:
 * dz/dx = ((c + 2f + i) − (a + 2d + g)) / (8·dx), dz/dy = ((g + 2h + i) − (a + 2b + c)) / (8·dy).
 */
export function hornSlope(z, spacing = SPACING_M) {
  if (!Array.isArray(z) || z.length !== 9 || z.some((v) => v == null || !Number.isFinite(v))) return null;
  const [a, b, c, d, , f, g, h, i] = z;
  const dzdx = (c + 2 * f + i - (a + 2 * d + g)) / (8 * spacing);
  const dzdy = (g + 2 * h + i - (a + 2 * b + c)) / (8 * spacing);
  return (Math.atan(Math.hypot(dzdx, dzdy)) * 180) / Math.PI;
}

/** McArthur's rule of thumb: upslope spread rate roughly doubles for every 10° of slope. */
export const slopeSpreadFactor = (deg) => (deg == null ? null : 2 ** (deg / 10));

/**
 * Estimated fine dead fuel (dry grass) moisture, % of dry weight: Fosberg's equilibrium moisture content
 * from temperature (°C → °F) and relative humidity. Fine dead fuels (1-hour timelag) follow the EMC within hours.
 */
export const fineFuelMoisture = (tempC, rh) => (tempC == null || rh == null ? null : Math.max(0, fosbergEmc(tempC * 1.8 + 32, rh)));

const ELEVATION_API = 'https://api.open-meteo.com/v1/elevation';

/** Slope at a point from 9 Open-Meteo elevation samples (Copernicus GLO-90). Throws a clear error on failure. */
export async function fetchSlope(lat, lon, fetchImpl = fetch) {
  const pts = grid3x3(lat, lon);
  const q = new URLSearchParams({ latitude: pts.map((p) => p.lat.toFixed(5)).join(','), longitude: pts.map((p) => p.lon.toFixed(5)).join(',') });
  const res = await fetchImpl(`${ELEVATION_API}?${q}`);
  if (!res.ok) throw new Error(`Open-Meteo elevation request failed (${res.status})`);
  const z = (await res.json()).elevation;
  const slope = hornSlope(z);
  if (slope == null) throw new Error('Open-Meteo elevation returned incomplete data');
  return { slope, elevation: z[4], factor: slopeSpreadFactor(slope), source: 'Open-Meteo Elevation API (Copernicus DEM GLO-90)' };
}

/** Lowest estimated fine dead fuel moisture in the afternoon (12–17 h Lima) of a date, with its hour. */
export function afternoonFuelMoisture(hours, date, limaDateStr, limaHour) {
  let best = null;
  for (const h of hours) {
    if (limaDateStr(h.time) !== date) continue;
    const hr = limaHour(h.time);
    if (hr < 12 || hr >= 17) continue;
    const m = fineFuelMoisture(h.temp, h.rh);
    if (m != null && (best == null || m < best.value)) best = { value: m, hour: hr };
  }
  return best;
}
