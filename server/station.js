import { limaDateStr, limaHour } from '../src/engine/time.js';
import { fetchPrevDay1 } from './yesterday.js';

// One real station: Cusco airport (SPZO) METAR from aviationweather.gov. Not in the valley: context only.
export const SPZO = { id: 'SPZO', name: 'Cusco airport (SPZO)', lat: -13.5357, lon: -71.9388, elev: 3249 };
const METAR_URL = 'https://aviationweather.gov/api/data/metar?ids=SPZO&format=json&hours=48';
const CACHE_MS = 30 * 60 * 1000;
const KT = 1.852;
let memo = null;
export const _resetStation = () => { memo = null; };

/** Relative humidity (%) from temperature and dew point, Magnus formula. */
export function rhFromDew(t, td) {
  if (!Number.isFinite(t) || !Number.isFinite(td)) return null;
  const g = (x) => (17.625 * x) / (243.04 + x);
  return Math.max(0, Math.min(100, 100 * Math.exp(g(td) - g(t))));
}

/** METAR JSON -> hourly-ish records { time, wind, gust, rh, temp } in km/h and %. */
export function parseMetar(list) {
  return (Array.isArray(list) ? list : [])
    .filter((m) => Number.isFinite(m.obsTime))
    .map((m) => ({
      time: new Date(m.obsTime * 1000).toISOString(),
      wind: Number.isFinite(m.wspd) ? Math.round(m.wspd * KT) : null,
      gust: Number.isFinite(m.wgst) ? Math.round(m.wgst * KT) : null,
      temp: Number.isFinite(m.temp) ? m.temp : null,
      rh: Number.isFinite(rhFromDew(m.temp, m.dewp)) ? Math.round(rhFromDew(m.temp, m.dewp)) : null,
    }))
    .sort((a, b) => a.time.localeCompare(b.time));
}

const daytime = (hours, date) => hours.filter((h) => limaDateStr(h.time) === date && limaHour(h.time) >= 6 && limaHour(h.time) < 18);
const maxOf = (xs) => (xs.length ? Math.round(Math.max(...xs)) : null);
const minOf = (xs) => (xs.length ? Math.round(Math.min(...xs)) : null);

/** Yesterday 06–18 at the airport: forecast (previous-day best_match) vs METAR observation. */
export function stationCompare(obs, prev1, date) {
  const o = daytime(obs, date);
  const f = daytime(prev1, date);
  if (!o.length || !f.length) return null;
  // METAR reports a gust only when it is notable; otherwise the sustained wind is the best measured value.
  const obsGust = maxOf(o.map((h) => (Number.isFinite(h.gust) ? h.gust : h.wind)).filter(Number.isFinite));
  return {
    date,
    forecast: { gust: maxOf(f.map((h) => h.gust).filter(Number.isFinite)), rh: minOf(f.map((h) => h.rh).filter(Number.isFinite)) },
    observed: { gust: obsGust, rh: minOf(o.map((h) => h.rh).filter(Number.isFinite)), reports: o.length, gustReports: o.filter((h) => Number.isFinite(h.gust)).length },
  };
}

export async function stationRecord(deps = {}) {
  const now = (deps.now ?? Date.now)();
  if (memo && now - memo.at < CACHE_MS) return memo.value;
  const fetchImpl = deps.fetchImpl ?? fetch;
  const [res, prev1] = await Promise.all([fetchImpl(METAR_URL, { headers: { 'User-Agent': 'nina-willay (hackathon prototype)' } }), fetchPrevDay1(SPZO.lat, SPZO.lon, fetchImpl)]);
  if (!res.ok) throw new Error(`metar ${res.status}`);
  const obs = parseMetar(await res.json());
  const yesterday = limaDateStr(now - 86400000);
  const value = { ok: true, station: SPZO, source: 'NOAA Aviation Weather Center METAR (aviationweather.gov)', generatedAt: new Date(now).toISOString(), latest: obs.at(-1) ?? null, yesterday: stationCompare(obs, prev1, yesterday) };
  memo = { at: now, value };
  return value;
}

/** GET /api/station — public, no personal data, cached 30 min. */
export async function stationHandler(req, deps) {
  if (req.method !== 'GET') return { status: 405, headers: { 'Cache-Control': 'no-store' }, body: { ok: false } };
  try {
    return { status: 200, headers: { 'Cache-Control': 'public, s-maxage=1800, max-age=600' }, body: await stationRecord(deps) };
  } catch {
    return { status: 502, headers: { 'Cache-Control': 'no-store' }, body: { ok: false, error: 'station source unavailable' } };
  }
}

export { stationText } from '../src/lib/station.js';
