#!/usr/bin/env node
// Builds src/data/similar_days.json from data/training.csv (2023–2026, Aug–Dec): per community, each day's
// five v0.3 features and the number of VIIRS detections within 10 km. Used by "Un día parecido".
import { readFileSync, writeFileSync } from 'node:fs';
const [head, ...rows] = readFileSync('data/training.csv', 'utf8').trim().split(/\r?\n/);
const cols = head.split(',');
const ix = (n) => cols.indexOf(n);
const FEATURES = ['ffwi_pm', 'rh_min', 'gust_max', 'dry_days', 'vpd_pm'];
const out = { note: 'From data/training.csv (scripts/build_similar_days.mjs). Row: [date, ...features, detections ≤ 10 km].', features: FEATURES, communities: {} };
for (const r of rows) {
  const v = r.split(',');
  const f = FEATURES.map((n) => Number(v[ix(n)]));
  if (f.some((x) => !Number.isFinite(x))) continue;
  (out.communities[v[ix('community')]] ??= []).push([v[ix('date')], ...f, Number(v[ix('detections')])]);
}
writeFileSync('src/data/similar_days.json', JSON.stringify(out));
console.log(Object.entries(out.communities).map(([k, a]) => `${k}:${a.length}`).join(' '));
