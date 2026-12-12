#!/usr/bin/env node
import { readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUTPUT = path.join(ROOT, 'src', 'data', 'firms_replay.json');
const API = 'https://firms.modaps.eosdis.nasa.gov/api';
// The FIRMS Area API accepts at most five days per request.
const MAX_DAYS_PER_REQUEST = 5;
const BBOX = { west: -72.4, south: -13.6, east: -71.7, north: -13.1 };
const PRODUCTS = [
  'VIIRS_NOAA20_SP', 'VIIRS_NOAA21_SP', 'VIIRS_SNPP_SP',
  'VIIRS_NOAA20_NRT', 'VIIRS_NOAA21_NRT', 'VIIRS_SNPP_NRT',
];
const PERIODS = [
  { start: '2026-09-01', end: '2026-10-31' },
  { start: '2025-09-01', end: '2025-10-31' },
];

async function readMapKey() {
  let env = process.env.FIRMS_MAP_KEY;
  try {
    const contents = await readFile(path.join(ROOT, '.env'), 'utf8');
    const match = contents.match(/^\s*FIRMS_MAP_KEY\s*=\s*(.*?)\s*$/m);
    if (!env && match) env = match[1].replace(/^(['"])(.*)\1$/, '$2');
  } catch (error) {
    if (error.code !== 'ENOENT') throw error;
  }
  if (!env) throw new Error('FIRMS_MAP_KEY is missing. Add it to the repo-root .env file; the key is never written to output.');
  return env;
}

function csvRows(text, requiredHeaders) {
  const lines = text.trim().split(/\r?\n/);
  const split = (line) => [...line.matchAll(/(?:^|,)(?:"((?:[^"]|"")*)"|([^,]*))/g)]
    .map((m) => (m[1] ?? m[2] ?? '').replace(/""/g, '"'));
  const headers = split(lines[0]);
  if (!requiredHeaders.every((header) => headers.includes(header))) {
    throw new Error('Unexpected NASA FIRMS CSV response.');
  }
  return lines.slice(1).filter(Boolean).map((line) => {
    const values = split(line);
    return Object.fromEntries(headers.map((header, i) => [header, values[i] ?? '']));
  });
}

function chunks(start, end) {
  const result = [];
  const cursor = new Date(`${start}T00:00:00Z`);
  const last = new Date(`${end}T00:00:00Z`);
  while (cursor <= last) {
    const chunkEnd = new Date(Math.min(cursor.getTime() + (MAX_DAYS_PER_REQUEST - 1) * 86400000, last.getTime()));
    result.push({ start: cursor.toISOString().slice(0, 10), end: chunkEnd.toISOString().slice(0, 10) });
    cursor.setTime(chunkEnd.getTime() + 86400000);
  }
  return result;
}

const numberOrNull = (value) => value === '' || value == null || !Number.isFinite(Number(value)) ? null : Number(value);
function normalize(row, product) {
  return {
    id: `firms-${row.satellite}-${row.acq_date}-${String(row.acq_time).padStart(4, '0')}-${Number(row.latitude)}-${Number(row.longitude)}`,
    latitude: Number(row.latitude),
    longitude: Number(row.longitude),
    acq_date: row.acq_date,
    acq_time: String(row.acq_time).padStart(4, '0'),
    satellite: row.satellite,
    instrument: row.instrument,
    confidence: numberOrNull(row.confidence) ?? row.confidence,
    frp: numberOrNull(row.frp),
    bright_ti4: numberOrNull(row.bright_ti4),
    bright_ti5: numberOrNull(row.bright_ti5),
    scan: numberOrNull(row.scan),
    track: numberOrNull(row.track),
    daynight: row.daynight,
    version: row.version,
    product,
  };
}

async function fetchProduct(mapKey, product, period) {
  const rows = [];
  const area = [BBOX.west, BBOX.south, BBOX.east, BBOX.north].join(',');
  for (const chunk of chunks(period.start, period.end)) {
    const dayRange = Math.round((Date.parse(`${chunk.end}T00:00:00Z`) - Date.parse(`${chunk.start}T00:00:00Z`)) / 86400000) + 1;
    const url = `${API}/area/csv/${encodeURIComponent(mapKey)}/${product}/${area}/${dayRange}/${chunk.start}`;
    const response = await fetch(url, { signal: AbortSignal.timeout(20000), redirect: 'error' });
    if (!response.ok) throw new Error(`NASA FIRMS request failed for ${product}, ${chunk.start}–${chunk.end} (HTTP ${response.status}).`);
    const body = await response.text();
    if (/^Invalid MAP_KEY|^Error/i.test(body.trim())) throw new Error(`NASA FIRMS rejected the key or request for ${product}, ${chunk.start}–${chunk.end}.`);
    rows.push(...csvRows(body, ['latitude', 'longitude', 'acq_date', 'acq_time', 'satellite', 'instrument', 'confidence', 'frp'])
      .map((row) => normalize(row, product))
      .filter((row) => row.latitude >= BBOX.south && row.latitude <= BBOX.north
        && row.longitude >= BBOX.west && row.longitude <= BBOX.east
        && row.acq_date >= chunk.start && row.acq_date <= chunk.end
        && /^(?:[01]\d|2[0-3])[0-5]\d$/.test(row.acq_time)));
  }
  return rows;
}

async function main() {
  const mapKey = await readMapKey();
  const availability = await fetch(`${API}/data_availability/csv/${encodeURIComponent(mapKey)}/all`, {
    signal: AbortSignal.timeout(20000),
    redirect: 'error',
  });
  if (!availability.ok) throw new Error(`NASA FIRMS availability request failed (HTTP ${availability.status}).`);
  const products = new Map(csvRows(await availability.text(), ['data_id', 'min_date', 'max_date'])
    .map((row) => [row.data_id, row]));
  let hotspots = [];
  let selectedPeriod = PERIODS[0];

  for (const period of PERIODS) {
    selectedPeriod = period;
    const periodRows = [];
    const results = await Promise.allSettled(PRODUCTS.map(async (product) => {
      const available = products.get(product);
      if (!available) return [];
      const start = period.start > available.min_date ? period.start : available.min_date;
      const end = period.end < available.max_date ? period.end : available.max_date;
      return start <= end ? fetchProduct(mapKey, product, { start, end }) : [];
    }));
    for (const [index, result] of results.entries()) {
      if (result.status === 'fulfilled') periodRows.push(...result.value);
      else console.warn(`Could not complete ${PRODUCTS[index]} for ${period.start} to ${period.end}.`);
    }
    hotspots = periodRows;
    if (hotspots.length) break;
    console.warn(`No FIRMS rows returned for ${period.start} to ${period.end}; trying another real dry-season period.`);
  }

  if (!hotspots.length) {
    console.error('No rows were returned for either queried period. No replay file was written; check the key, product availability, and network, then retry.');
    process.exitCode = 2;
    return;
  }

  // Products are ordered with standard processing first when a detection overlaps.
  const unique = [...new Map(hotspots.reverse().map((row) => [row.id, row])).values()]
    .sort((a, b) => `${a.acq_date}${a.acq_time}`.localeCompare(`${b.acq_date}${b.acq_time}`));
  const document = {
    source: 'NASA FIRMS',
    metadata: {
      source: 'NASA FIRMS',
      products: [...new Set(unique.map((row) => row.product))],
      bbox: BBOX,
      dateRange: { start: selectedPeriod.start, end: selectedPeriod.end },
      downloadedAt: new Date().toISOString(),
      note: 'Historical replay; a hotspot is not a confirmed fire',
    },
    hotspots: unique,
  };
  await writeFile(OUTPUT, `${JSON.stringify(document, null, 2)}\n`, 'utf8');
  console.log(`Wrote ${unique.length} real NASA FIRMS hotspots to src/data/firms_replay.json (${selectedPeriod.start} to ${selectedPeriod.end}).`);
}

main().catch(() => {
  console.error('NASA FIRMS download failed. Check the local FIRMS_MAP_KEY and network connection.');
  process.exitCode = 1;
});
