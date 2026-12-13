#!/usr/bin/env node
// Node 22+. Run with --historical for a full backfill, or without flags for daily updates.
// FIRMS uses UTC calendar dates: https://firms.modaps.eosdis.nasa.gov/api/area/
import { readFile, writeFile, rename, rm } from 'node:fs/promises';
import { parseEnv } from 'node:util';
import { fileURLToPath } from 'node:url';

const OUTPUT = fileURLToPath(new URL('../src/data/firms_replay.json', import.meta.url));
const API = 'https://firms.modaps.eosdis.nasa.gov/api';
const BBOX = { west: -72.4, south: -13.6, east: -71.7, north: -13.1 };
const AREA = [BBOX.west, BBOX.south, BBOX.east, BBOX.north].join(',');
const START = '2026-09-01';
const OVERLAP_DAYS = 7;
const MAX_DAYS = 5;
const DAY = 86_400_000;
const SATELLITES = { NOAA20: 'N20', NOAA21: 'N21', SNPP: 'N' };
const PRODUCTS = Object.keys(SATELLITES).flatMap((name) => ['SP', 'NRT'].map((kind) => `VIIRS_${name}_${kind}`));
const FIELDS = [
  'latitude', 'longitude', 'bright_ti4', 'scan', 'track', 'acq_date', 'acq_time',
  'satellite', 'instrument', 'confidence', 'version', 'bright_ti5', 'frp', 'daynight',
];

async function readOptional(path) {
  try {
    return await readFile(path, 'utf8');
  } catch (error) {
    if (error.code !== 'ENOENT') throw error;
    return null;
  }
}

async function readMapKey() {
  const key = process.env.FIRMS_MAP_KEY || parseEnv(await readOptional(new URL('../.env', import.meta.url)) ?? '').FIRMS_MAP_KEY;
  if (!key?.trim()) throw new Error('Set FIRMS_MAP_KEY in the local .env or the GitHub Actions repository secrets.');
  return key.trim();
}

const dateOf = (ms) => new Date(ms).toISOString().slice(0, 10);
const validDate = (date) => /^\d{4}-\d{2}-\d{2}$/.test(date) && Number.isFinite(Date.parse(date)) && dateOf(Date.parse(date)) === date;
const earlier = (a, b) => a < b ? a : b;
const later = (a, b) => a > b ? a : b;

// FIRMS returns simple scalar columns. Accept a header alone as a successful empty query.
async function requestCsv(url, fields, label) {
  let response, body;
  try {
    response = await fetch(url, { signal: AbortSignal.timeout(30000), redirect: 'error' });
    body = await response.text();
  } catch {
    throw new Error(`FIRMS network failure for ${label}.`);
  }
  if (!response.ok) throw new Error(`FIRMS HTTP ${response.status} for ${label}.`);
  const [header, ...lines] = body.trim().split(/\r?\n/);
  const columns = header.split(',');
  if (!fields.every((field) => columns.includes(field)) || new Set(columns).size !== columns.length) {
    throw new Error(`Invalid FIRMS header for ${label}. Check the MAP_KEY and API availability.`);
  }
  return lines.map((line) => {
    const values = line.split(',');
    if (values.length !== columns.length) throw new Error(`Incomplete FIRMS row for ${label}.`);
    return Object.fromEntries(columns.map((field, index) => [field, values[index].trim()]));
  });
}

function number(value) {
  if (!/^-?\d+(\.\d+)?$/.test(value) || !Number.isFinite(Number(value))) {
    throw new Error('Invalid numeric value in the VIIRS response.');
  }
  return Number(value);
}

function normalize(row, product, start, end) {
  const latitude = number(row.latitude);
  const longitude = number(row.longitude);
  const time = row.acq_time.padStart(4, '0');
  const date = row.acq_date;
  if (latitude < BBOX.south || latitude > BBOX.north || longitude < BBOX.west || longitude > BBOX.east
    || !validDate(date) || date < start || date > end || !/^\d{1,4}$/.test(row.acq_time)
    || !/^(?:[01]\d|2[0-3])[0-5]\d$/.test(time) || row.instrument !== 'VIIRS'
    || row.satellite !== SATELLITES[product.split('_')[1]] || !/^[lnh]$/.test(row.confidence)
    || !/^[DN]$/.test(row.daynight) || !/^\d+(?:\.\d+)?(?:NRT|URT|RT)?$/.test(row.version)) {
    throw new Error(`Invalid VIIRS detection for ${product}, ${start} to ${end}.`);
  }
  return {
    id: `firms-${row.satellite}-${date}-${time}-${latitude}-${longitude}`,
    latitude, longitude, acq_date: date, acq_time: time,
    satellite: row.satellite, instrument: row.instrument, confidence: row.confidence,
    frp: number(row.frp), bright_ti4: number(row.bright_ti4), bright_ti5: number(row.bright_ti5),
    scan: number(row.scan), track: number(row.track),
    daynight: row.daynight, version: row.version, product,
  };
}

async function fetchProduct(key, product, start, end) {
  const detections = [];
  for (let ms = Date.parse(start); ms <= Date.parse(end); ms += MAX_DAYS * DAY) {
    const days = Math.min(MAX_DAYS, (Date.parse(end) - ms) / DAY + 1);
    const first = dateOf(ms);
    const last = dateOf(ms + (days - 1) * DAY);
    const url = `${API}/area/csv/${key}/${product}/${AREA}/${days}/${first}`;
    const rows = await requestCsv(url, FIELDS, `${product}, ${first} to ${last}`);
    for (const row of rows) detections.push(normalize(row, product, first, last));
  }
  console.log(`${product} ${start} to ${end} UTC: ${detections.length} detections.`);
  return detections;
}

async function download(key, start, previousCoverage) {
  const available = await requestCsv(`${API}/data_availability/csv/${key}/all`,
    ['data_id', 'min_date', 'max_date'], 'product availability');
  const today = dateOf(Date.now());
  const checked = {};
  const requests = [];
  for (const product of PRODUCTS) {
    const matches = available.filter((item) => item.data_id === product);
    const range = matches[0];
    if (matches.length !== 1 || !validDate(range.min_date) || !validDate(range.max_date) || range.min_date > range.max_date) {
      throw new Error(`Missing or invalid FIRMS availability for ${product}.`);
    }
    // If one feed lags behind the others, resume it from its own watermark.
    const through = previousCoverage?.[product];
    const resume = through && through < start && range.max_date > through
      ? later(START, dateOf(Date.parse(through) - (OVERLAP_DAYS - 1) * DAY))
      : start;
    const first = later(resume, range.min_date);
    const last = earlier(today, range.max_date);
    if (first > last) continue;
    checked[product] = last;
    requests.push({ product, first, last });
  }
  if (!requests.length) throw new Error('No VIIRS product covers the requested period.');
  const rows = await Promise.all(requests.map(({ product, first, last }) => fetchProduct(key, product, first, last)));
  return { rows: rows.flat(), checked };
}

async function main() {
  const args = process.argv.slice(2);
  if (args.length && (args.length !== 1 || args[0] !== '--historical')) {
    throw new Error('Usage: node scripts/fetch_firms.mjs [--historical]');
  }
  const original = await readOptional(OUTPUT);
  const previous = original === null ? null : JSON.parse(original);
  const meta = previous?.metadata;
  if (original !== null && (!Array.isArray(previous?.hotspots) || meta?.dateRange?.start !== START
    || !validDate(meta.dateRange.end) || Object.keys(BBOX).some((k) => meta.bbox?.[k] !== BBOX[k]))) {
    throw new Error('Existing replay has an unexpected format or region.');
  }
  const start = !previous || args.includes('--historical') ? START
    : later(START, dateOf(Date.parse(meta.dateRange.end) - (OVERLAP_DAYS - 1) * DAY));
  const key = await readMapKey();
  const { rows, checked } = await download(encodeURIComponent(key), start, meta?.checkedThroughByProduct);
  const byId = new Map(previous?.hotspots.map((row) => [row.id, row]) ?? []);
  const initialSize = byId.size;
  if (previous && initialSize !== previous.hotspots.length) throw new Error('Duplicate IDs in existing replay.');
  // An observation can move from near-real-time to standard processing.
  for (const row of rows) {
    const existing = byId.get(row.id);
    if (!existing || !existing.product.endsWith('_SP') || row.product.endsWith('_SP')) byId.set(row.id, row);
  }
  if (!byId.size) {
    console.log('Valid FIRMS query returned no detections. No replay created.');
    return;
  }
  const hotspots = [...byId.values()].sort((a, b) => (a.acq_date + a.acq_time).localeCompare(b.acq_date + b.acq_time));
  const checkedThrough = { ...meta?.checkedThroughByProduct };
  for (const [product, end] of Object.entries(checked)) {
    checkedThrough[product] = later(end, checkedThrough[product] ?? START);
  }
  const end = Object.values(checkedThrough).reduce(later, meta?.dateRange.end ?? START);
  const metadata = {
    ...meta,
    source: 'NASA FIRMS',
    sourceUrl: `${API}/area/`,
    products: [...new Set(hotspots.map((row) => row.product))],
    bbox: BBOX,
    dateRange: { start: START, end },
    timeZone: 'UTC',
    checkedThroughByProduct: checkedThrough,
    lastDetectionDate: hotspots.at(-1).acq_date,
    note: 'Historical replay; a hotspot is not a confirmed fire',
  };
  const replay = { source: 'NASA FIRMS', metadata, hotspots };
  // A new coverage day (even without detections) matters. A new run timestamp alone does not.
  if (JSON.stringify(replay) === JSON.stringify(previous)) {
    console.log('No change in coverage or detections. Replay unchanged.');
    return;
  }
  metadata.downloadedAt = new Date().toISOString();
  const json = JSON.stringify(replay, null, 2) + '\n';
  if (json.includes(key)) throw new Error('Refusing to write sensitive data.');
  const temp = `${OUTPUT}.${process.pid}.tmp`;
  try {
    await writeFile(temp, json, { flag: 'wx' });
    if (await readOptional(OUTPUT) !== original) throw new Error('Replay changed during download. Retry the update.');
    await rename(temp, OUTPUT);
  } finally {
    await rm(temp, { force: true });
  }
  console.log(`Checked through ${end} UTC. Added ${hotspots.length - initialSize} detections, ${hotspots.length} total.`);
}

main().catch((error) => {
  console.error(error instanceof SyntaxError ? 'Invalid replay JSON.' : error.message);
  process.exitCode = 1;
});
