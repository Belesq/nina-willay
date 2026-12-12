#!/usr/bin/env node
import { readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUTPUT = path.join(ROOT, 'src', 'data', 'firms_replay.json');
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

function csvRows(text) {
  const lines = text.trim().split(/\r?\n/);
  if (lines.length < 2) return [];
  const split = (line) => [...line.matchAll(/(?:^|,)(?:"((?:[^"]|"")*)"|([^,]*))/g)]
    .map((m) => (m[1] ?? m[2] ?? '').replace(/""/g, '"'));
  const headers = split(lines[0]);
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
    const chunkEnd = new Date(Math.min(cursor.getTime() + 9 * 86400000, last.getTime()));
    result.push({ start: cursor.toISOString().slice(0, 10), end: chunkEnd.toISOString().slice(0, 10) });
    cursor.setTime(chunkEnd.getTime() + 86400000);
  }
  return result;
}

const numberOrNull = (value) => value === '' || value == null || !Number.isFinite(Number(value)) ? null : Number(value);
function normalize(row, product) {
  return {
    id: `firms-${product}-${row.acq_date}-${row.acq_time}-${row.latitude}-${row.longitude}`,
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
    const url = `https://firms.modaps.eosdis.nasa.gov/api/area/csv/${encodeURIComponent(mapKey)}/${product}/${area}/${dayRange}/${chunk.end}`;
    const response = await fetch(url);
    if (!response.ok) throw new Error(`NASA FIRMS request failed for ${product}, ${chunk.start}–${chunk.end} (HTTP ${response.status}).`);
    const body = await response.text();
    if (/^Invalid MAP_KEY|^Error/i.test(body.trim())) throw new Error(`NASA FIRMS rejected the key or request for ${product}, ${chunk.start}–${chunk.end}.`);
    rows.push(...csvRows(body).map((row) => normalize(row, product)));
  }
  return rows;
}

async function main() {
  const mapKey = await readMapKey();
  let hotspots = [];
  let selectedPeriod = PERIODS[0];
  let selectedProducts = [];

  for (const period of PERIODS) {
    selectedPeriod = period;
    const periodRows = [];
    for (const product of PRODUCTS) {
      try {
        const rows = await fetchProduct(mapKey, product, period);
        if (rows.length) {
          periodRows.push(...rows);
          selectedProducts.push(product);
        }
      } catch (error) {
        // Keep the credential and server response out of logs.
        console.warn(`${error.message} Continuing with other VIIRS products.`);
      }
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

  const unique = [...new Map(hotspots.map((row) => [row.id, row])).values()]
    .sort((a, b) => `${a.acq_date}${a.acq_time}`.localeCompare(`${b.acq_date}${b.acq_time}`));
  const document = {
    metadata: {
      source: 'NASA FIRMS',
      products: [...new Set(selectedProducts)],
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

main().catch((error) => {
  console.error(error.message);
  process.exitCode = 1;
});
