// Simplify a GeoJSON boundary for the web: Douglas–Peucker + 4-decimal coordinates (~11 m).
// Usage: node scripts/simplify_geojson.mjs <in.geojson> <out.geojson> [toleranceDeg=0.0002]
import { readFileSync, writeFileSync } from 'node:fs';

const [input, output, tol = '0.0002'] = process.argv.slice(2);
if (!input || !output) {
  console.error('Usage: node scripts/simplify_geojson.mjs <in.geojson> <out.geojson> [toleranceDeg]');
  process.exit(1);
}
const TOL = Number(tol);

function perpDist(p, a, b) {
  const [x, y] = p, [x1, y1] = a, [x2, y2] = b;
  const dx = x2 - x1, dy = y2 - y1;
  if (dx === 0 && dy === 0) return Math.hypot(x - x1, y - y1);
  const t = Math.max(0, Math.min(1, ((x - x1) * dx + (y - y1) * dy) / (dx * dx + dy * dy)));
  return Math.hypot(x - (x1 + t * dx), y - (y1 + t * dy));
}

// Iterative Douglas–Peucker (keeps first and last point).
function simplifyLine(pts) {
  if (pts.length < 4) return pts;
  const keep = new Uint8Array(pts.length);
  keep[0] = keep[pts.length - 1] = 1;
  const stack = [[0, pts.length - 1]];
  while (stack.length) {
    const [s, e] = stack.pop();
    let max = 0, idx = -1;
    for (let i = s + 1; i < e; i++) {
      const d = perpDist(pts[i], pts[s], pts[e]);
      if (d > max) { max = d; idx = i; }
    }
    if (max > TOL && idx > 0) {
      keep[idx] = 1;
      stack.push([s, idx], [idx, e]);
    }
  }
  return pts.filter((_, i) => keep[i]);
}

const round = (n) => Math.round(n * 1e4) / 1e4;
const ring = (r) => {
  const out = simplifyLine(r).map(([x, y]) => [round(x), round(y)]);
  const dedup = out.filter((p, i) => i === 0 || p[0] !== out[i - 1][0] || p[1] !== out[i - 1][1]);
  return dedup.length >= 4 ? dedup : null; // a valid ring needs ≥ 4 points
};
const polygon = (rings) => rings.map(ring).filter(Boolean);

const data = JSON.parse(readFileSync(input, 'utf8'));
let before = 0, after = 0;
const count = (g) => JSON.stringify(g.coordinates).split('],[').length;
const features = data.features.map((f) => {
  before += count(f.geometry);
  const g = f.geometry;
  const coordinates = g.type === 'Polygon' ? polygon(g.coordinates) : g.type === 'MultiPolygon' ? g.coordinates.map(polygon).filter((p) => p.length) : g.coordinates;
  const geometry = { type: g.type, coordinates };
  after += count(geometry);
  return { type: 'Feature', properties: f.properties, geometry };
});
const json = JSON.stringify({ type: 'FeatureCollection', features });
writeFileSync(output, json);
console.log(`points ${before} -> ${after}; ${(json.length / 1024).toFixed(1)} KB written to ${output}`);
