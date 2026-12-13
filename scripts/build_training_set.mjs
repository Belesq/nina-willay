#!/usr/bin/env node
/**
 * Builds data/training.csv for the v0.3 model exactly as pre-registered in docs/VALIDATION.md
 * ("v0.3 pre-registered method"). Usage: node scripts/build_training_set.mjs
 * Needs FIRMS_MAP_KEY in .env.local or .env (never printed). Raw API responses are cached under
 * data/raw/ (gitignored). The CSV holds only derived weather features and detection counts.
 */
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { parseEnv } from 'node:util';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { COMMUNITIES } from '../src/data/communities.js';
import { FEATURES, featuresFor } from '../src/engine/v03.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const RAW = path.join(ROOT, 'data', 'raw');
const OUT = path.join(ROOT, 'data', 'training.csv');
const FIRMS = 'https://firms.modaps.eosdis.nasa.gov/api';
const AREA = '-72.4,-13.6,-71.7,-13.1';
const SATS = ['SNPP', 'NOAA20', 'NOAA21'];
const SAT_CODE = { SNPP: 'N', NOAA20: 'N20', NOAA21: 'N21' };
const MAX_DAYS = 5; // FIRMS area API day range
const RADIUS_KM = 10;
const SEASONS = [
  { year: 2023, split: 'train', start: '2023-08-01', end: '2023-12-12' },
  { year: 2024, split: 'train', start: '2024-08-01', end: '2024-12-12' },
  { year: 2025, split: 'train', start: '2025-08-01', end: '2025-12-12' },
  { year: 2026, split: 'test', start: '2026-09-01', end: '2026-12-12' },
];
const HOURLY = ['temperature_2m', 'relative_humidity_2m', 'wind_speed_10m', 'wind_gusts_10m', 'precipitation', 'vapour_pressure_deficit'];

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const DAY = 86400000;
const addDays = (ymd, n) => new Date(Date.parse(`${ymd}T00:00:00Z`) + n * DAY).toISOString().slice(0, 10);
const range = (a, b) => { const out = []; for (let d = a; d <= b; d = addDays(d, 1)) out.push(d); return out; };

async function readKey() {
  for (const f of ['.env.local', '.env']) {
    try {
      const k = parseEnv(await readFile(path.join(ROOT, f), 'utf8')).FIRMS_MAP_KEY;
      if (k?.trim()) return k.trim();
    } catch (e) { if (e.code !== 'ENOENT') throw e; }
  }
  throw new Error('FIRMS_MAP_KEY not found in .env.local or .env');
}

async function cached(file, fetcher) {
  const p = path.join(RAW, file);
  try { return await readFile(p, 'utf8'); } catch (e) { if (e.code !== 'ENOENT') throw e; }
  const body = await fetcher();
  await writeFile(p, body, 'utf8');
  return body;
}

async function get(url, label, key) {
  for (let attempt = 1; attempt <= 4; attempt++) {
    const res = await fetch(url, { signal: AbortSignal.timeout(60000) }).catch(() => null);
    const body = res ? await res.text() : '';
    if (res?.ok) return body;
    // Never echo the URL (it contains the key); redact the body just in case.
    console.log(`  ${label}: HTTP ${res?.status ?? 'network error'} (attempt ${attempt}) ${body.split(key).join('[key]').slice(0, 120)}`);
    await sleep(5000 * attempt);
  }
  throw new Error(`Failed: ${label}`);
}

function parseCsv(text) {
  const [header, ...lines] = text.trim().split(/\r?\n/);
  const cols = header.split(',');
  return lines.filter(Boolean).map((l) => Object.fromEntries(l.split(',').map((v, i) => [cols[i], v.trim()])));
}

function km(aLat, aLon, bLat, bLon) {
  const r = (d) => (d * Math.PI) / 180;
  const a = Math.sin(r(bLat - aLat) / 2) ** 2 + Math.cos(r(aLat)) * Math.cos(r(bLat)) * Math.sin(r(bLon - aLon) / 2) ** 2;
  return 6371.0088 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

const limaDate = (acqDate, acqTime) => {
  const t = String(acqTime).padStart(4, '0');
  return new Date(Date.parse(`${acqDate}T${t.slice(0, 2)}:${t.slice(2)}:00Z`) - 5 * 3600000).toISOString().slice(0, 10);
};

async function detections(key, availability) {
  const all = [];
  for (const s of SEASONS) {
    // UTC dates covering the Lima days of the season (a Lima day ends at 05:00 UTC the next day).
    const days = range(s.start, addDays(s.end, 1));
    for (const sat of SATS) {
      for (let i = 0; i < days.length; i += MAX_DAYS) {
        const chunk = days.slice(i, i + MAX_DAYS);
        // Pre-registered rule: SP where the availability endpoint lists the date, otherwise NRT.
        const pick = (d) => ['SP', 'NRT'].find((k) => { const a = availability[`VIIRS_${sat}_${k}`]; return a && d >= a.min && d <= a.max; });
        const groups = {};
        for (const d of chunk) { const k = pick(d); if (k) (groups[k] ??= []).push(d); }
        for (const [kind, ds] of Object.entries(groups)) {
          const product = `VIIRS_${sat}_${kind}`;
          const file = `firms_${product}_${ds[0]}_${ds.length}.csv`;
          const body = await cached(file, async () => {
            await sleep(400);
            return get(`${FIRMS}/area/csv/${key}/${product}/${AREA}/${ds.length}/${ds[0]}`, `${product} ${ds[0]}+${ds.length}`, key);
          });
          if (!body.startsWith('latitude')) throw new Error(`Unexpected FIRMS response for ${product} ${ds[0]}`);
          for (const row of parseCsv(body)) {
            if (!ds.includes(row.acq_date) || row.satellite !== SAT_CODE[sat]) continue;
            all.push({ lat: Number(row.latitude), lon: Number(row.longitude), date: limaDate(row.acq_date, row.acq_time), product });
          }
        }
      }
    }
  }
  return all;
}

async function weather(c, s) {
  const start = `${s.year}-07-01`;
  const body = await cached(`weather_${c.id}_${start}_${s.end}.json`, async () => {
    await sleep(300);
    const q = new URLSearchParams({ latitude: String(c.lat), longitude: String(c.lon), start_date: start, end_date: s.end,
      hourly: HOURLY.join(','), timezone: 'America/Lima', wind_speed_unit: 'kmh' });
    return get(`https://archive-api.open-meteo.com/v1/archive?${q}`, `weather ${c.id} ${s.year}`, '\u0000');
  });
  const h = JSON.parse(body).hourly;
  return h.time.map((t, i) => ({ time: new Date(`${t}:00-05:00`).toISOString(),
    temp: h.temperature_2m[i], rh: h.relative_humidity_2m[i], wind: h.wind_speed_10m[i], gust: h.wind_gusts_10m[i],
    precip: h.precipitation[i], vpd: h.vapour_pressure_deficit[i] }));
}

async function main() {
  await mkdir(RAW, { recursive: true });
  const key = await readKey();
  const avail = parseCsv(await get(`${FIRMS}/data_availability/csv/${key}/all`, 'availability', key));
  const availability = Object.fromEntries(avail.map((a) => [a.data_id, { min: a.min_date, max: a.max_date }]));
  for (const sat of SATS) for (const k of ['SP', 'NRT']) console.log(`VIIRS_${sat}_${k}: ${availability[`VIIRS_${sat}_${k}`]?.min ?? '-'} to ${availability[`VIIRS_${sat}_${k}`]?.max ?? '-'}`);
  const dets = await detections(key, availability);
  console.log(`FIRMS detections in bbox: ${dets.length}`);
  const rows = ['year,split,community,date,' + FEATURES.join(',') + ',detections,target'];
  let missing = 0;
  for (const s of SEASONS) {
    for (const c of COMMUNITIES) {
      const hours = await weather(c, s);
      const startMs = Date.parse(`${s.year}-07-01T00:00:00-05:00`);
      for (const date of range(s.start, s.end)) {
        const f = featuresFor(hours, date, startMs);
        const n = dets.filter((d) => d.date === date && km(c.lat, c.lon, d.lat, d.lon) <= RADIUS_KM).length;
        if (FEATURES.some((k) => f[k] == null)) missing++;
        rows.push([s.year, s.split, c.id, date, ...FEATURES.map((k) => (f[k] == null ? '' : Number(f[k].toFixed(3)))), n, n > 0 ? 1 : 0].join(','));
      }
    }
  }
  await writeFile(OUT, rows.join('\n') + '\n', 'utf8');
  console.log(`Wrote data/training.csv: ${rows.length - 1} community-days, ${missing} with a missing feature.`);
}

if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) {
  main().catch((e) => { console.error(e.message); process.exitCode = 1; });
}
