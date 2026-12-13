import { fetchHourly } from '../src/engine/weather.js';
import { limaDateStr } from '../src/engine/time.js';
import { distanceKm } from '../src/lib/geo.js';
import { verifyDays } from '../src/lib/yesterday.js';
import replay from '../src/data/firms_replay.json' with { type: 'json' };
import { COMMUNITY_IDS, findCommunity } from './report.js';
import { firmsHandler } from './firms.js';

const PREV_API = 'https://previous-runs-api.open-meteo.com/v1/forecast';
const CACHE_MS = 3 * 3600 * 1000;
const memo = new Map();
export const _resetYesterday = () => memo.clear();

/** Previous Runs API: what the model said about one day earlier (previous_day1), as hourly records. */
export async function fetchPrevDay1(lat, lon, fetchImpl = fetch) {
  const v = ['temperature_2m', 'relative_humidity_2m', 'wind_speed_10m', 'wind_gusts_10m', 'precipitation'].map((x) => `${x}_previous_day1`).join(',');
  const p = new URLSearchParams({ latitude: String(lat), longitude: String(lon), hourly: v, past_days: '31', forecast_days: '1', timezone: 'America/Lima', wind_speed_unit: 'kmh' });
  const res = await fetchImpl(`${PREV_API}?${p}`);
  if (!res.ok) throw new Error(`Open-Meteo previous runs failed (${res.status})`);
  const h = (await res.json()).hourly;
  return h.time.map((t, i) => ({
    time: new Date(`${t}:00-05:00`).toISOString(),
    temp: h.temperature_2m_previous_day1[i], rh: h.relative_humidity_2m_previous_day1[i],
    wind: h.wind_speed_10m_previous_day1[i], gust: h.wind_gusts_10m_previous_day1[i], precip: h.precipitation_previous_day1[i],
  }));
}

/** FIRMS detections within 10 km per Lima day: the historical replay plus the live 48 h layer. */
export async function firmsCounts(c, deps = {}) {
  const pts = replay.hotspots.map((h) => ({ lat: h.latitude, lon: h.longitude, time: Date.parse(`${h.acq_date}T${h.acq_time.slice(0, 2)}:${h.acq_time.slice(2)}:00Z`) }));
  const covered = new Set();
  const start = replay.metadata?.dateRange?.start, end = replay.metadata?.dateRange?.end;
  for (let d = start; d && d <= end; d = new Date(Date.parse(`${d}T12:00:00Z`) + 86400000).toISOString().slice(0, 10)) covered.add(d);
  try {
    const live = await firmsHandler({ method: 'GET' }, { fetchImpl: deps.fetchImpl });
    if (live.body?.ok) {
      for (const d of live.body.detections) pts.push({ lat: d.lat, lon: d.lon, time: Date.parse(d.time) });
      const now = Date.now();
      for (let i = 0; i <= live.body.days; i++) covered.add(limaDateStr(now - i * 86400000));
    }
  } catch { /* live layer optional */ }
  const seen = new Set();
  const out = {};
  for (const d of covered) out[d] = 0; // a covered day with no detection is 0, not unknown
  for (const p of pts) {
    const key = `${p.lat.toFixed(4)},${p.lon.toFixed(4)},${p.time}`;
    if (seen.has(key) || distanceKm({ lat: c.lat, lon: c.lon }, { lat: p.lat, lon: p.lon }) > 10) continue;
    seen.add(key);
    const d = limaDateStr(p.time);
    out[d] = (out[d] ?? 0) + 1;
  }
  return { counts: out, coverageEnd: replay.metadata?.dateRange?.end ?? null };
}

/** The record for one community, cached 3 h per instance. Stored 05:00 forecasts win over reconstructions. */
export async function yesterdayRecord(cid, deps = {}) {
  const c = findCommunity(cid);
  const now = (deps.now ?? Date.now)();
  const hit = memo.get(cid);
  if (hit && now - hit.at < CACHE_MS) return hit.value;
  const fetchImpl = deps.fetchImpl ?? fetch;
  const [weather, prev1, firms] = await Promise.all([fetchHourly(c.lat, c.lon, fetchImpl), fetchPrevDay1(c.lat, c.lon, fetchImpl), firmsCounts(c, { fetchImpl })]);
  const stored = deps.store ? await deps.store.forecastsOf(cid, 31) : {};
  const today = limaDateStr(now);
  const r = verifyDays(c, { history: weather.history, prev1, stored, firms: firms.counts }, today);
  // FIRMS counts are only meaningful where coverage exists (replay to its end date, live layer for the last 2 days).
  const value = { ok: true, community: cid, generatedAt: new Date(now).toISOString(), ...r, observedSource: 'Open-Meteo best estimate (not station data)' };
  memo.set(cid, { at: now, value });
  return value;
}

/** GET /api/yesterday?community=calca — public, no personal data, cached 3 h. */
export async function yesterdayHandler(req, deps) {
  const cid = String(req.query?.community ?? '').toLowerCase();
  if (req.method !== 'GET') return { status: 405, headers: { 'Cache-Control': 'no-store' }, body: { ok: false } };
  if (!COMMUNITY_IDS.includes(cid)) return { status: 400, headers: { 'Cache-Control': 'no-store' }, body: { ok: false, error: 'unknown community' } };
  try {
    const body = await yesterdayRecord(cid, deps);
    return { status: 200, headers: { 'Cache-Control': 'public, s-maxage=10800, max-age=600' }, body };
  } catch {
    return { status: 502, headers: { 'Cache-Control': 'no-store' }, body: { ok: false, error: 'weather source unavailable' } };
  }
}
