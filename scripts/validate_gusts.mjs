#!/usr/bin/env node
// Re-runs the pre-registered v1 "¿Acertamos ayer?" rule (docs/VALIDATION.md, unchanged) over the same 30 days,
// once with the best_match forecast (as published) and once with the multi-model maximum gust, which also
// drives the precautionary avoid-hours rule. Forecast = previous_day1 runs; observed = Open-Meteo best estimate.
import { COMMUNITIES } from '../src/data/communities.js';
import { fetchHourly, gustRange, withGustRange, GUST_MODELS } from '../src/engine/weather.js';
import { fetchPrevDay1 } from '../server/yesterday.js';
import { verifyDays } from '../src/lib/yesterday.js';

const today = process.argv[2] ?? '2026-12-13';
const PREV = 'https://previous-runs-api.open-meteo.com/v1/forecast';

async function prevModels(c) {
  const p = new URLSearchParams({ latitude: String(c.lat), longitude: String(c.lon), hourly: 'wind_gusts_10m_previous_day1', models: GUST_MODELS.join(','), past_days: '31', forecast_days: '1', timezone: 'America/Lima', wind_speed_unit: 'kmh' });
  const j = await (await fetch(`${PREV}?${p}`)).json();
  const used = GUST_MODELS.filter((m) => j.hourly[`wind_gusts_10m_previous_day1_${m}`]?.some(Number.isFinite));
  return { range: gustRange(j.hourly, '_previous_day1'), used };
}

const rows = [];
for (const c of COMMUNITIES) {
  const [w, prev1, models] = await Promise.all([fetchHourly(c.lat, c.lon), fetchPrevDay1(c.lat, c.lon), prevModels(c)]);
  // The observed side is the plain best estimate: no model range, so its avoid hours are computed as before.
  const history = w.history.map(({ gustMin, gustMax, gustModels, ...h }) => h);
  const a = verifyDays(c, { history, prev1 }, today);
  const multi = withGustRange(prev1, models.range).map((h) => (Number.isFinite(h.gustMax) ? { ...h, gust: h.gustMax } : h));
  const b = verifyDays(c, { history, prev1: multi }, today);
  const gustHits = (r) => r.days.filter((d) => d.gust.hit).length;
  const avoidHits = (r) => r.days.filter((d) => d.avoid.hit).length;
  const bias = (r) => Math.round(r.days.reduce((s, d) => s + (d.gust.fc - d.gust.obs), 0) / Math.max(1, r.days.length));
  rows.push({ id: c.name, a: `${a.hits}/${a.total}`, b: `${b.hits}/${b.total}`, ga: gustHits(a), gb: gustHits(b), va: avoidHits(a), vb: avoidHits(b), biasA: bias(a), biasB: bias(b), n: a.total, used: models.used.join(', ') });
}
console.log(JSON.stringify(rows, null, 1));
