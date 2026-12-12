// Protected areas (SERNANP boundary, simplified with scripts/simplify_geojson.mjs).
// Served from public/data and fetched only when needed (layer shown or a burn being declared).
export const PROTECTED_URL = '/data/protected_areas.geojson';
export const NEAR_PROTECTED_KM = 5;

// SERNANP category names (Spanish) -> English for the UI.
const CATEGORY_EN = {
  'Santuario Histórico': 'Historic Sanctuary',
  'Santuario Nacional': 'National Sanctuary',
  'Parque Nacional': 'National Park',
  'Reserva Nacional': 'National Reserve',
  'Área de Conservación Regional': 'Regional Conservation Area',
};

let cache = null;
/** Resolves to [{ name, category, source, sourceUrl, polys: [[[[lon, lat], ...] ring, ...] polygon, ...], feature }]. */
export function loadProtectedAreas() {
  if (!cache) {
    cache = fetch(PROTECTED_URL)
      .then((r) => {
        if (!r.ok) throw new Error(`Protected areas file not found (${r.status})`);
        return r.json();
      })
      .then((g) => g.features.map((f) => {
        const p = f.properties ?? {};
        const polys = f.geometry.type === 'Polygon' ? [f.geometry.coordinates] : f.geometry.coordinates;
        return {
          name: p.NOMBRE ?? p.name ?? 'Protected area',
          category: CATEGORY_EN[p['CATEGORíAS'] ?? p.CATEGORIAS] ?? p.category ?? p['CATEGORíAS'] ?? '',
          source: p.source ?? 'SERNANP',
          sourceUrl: p.sourceUrl ?? null,
          polys,
          feature: f,
        };
      }))
      .catch((e) => {
        cache = null; // allow a retry
        throw e;
      });
  }
  return cache;
}

// Local planar projection (km) around a reference latitude: accurate enough at a few km.
const proj = (lat0) => ([lon, lat]) => [lon * 111.32 * Math.cos((lat0 * Math.PI) / 180), lat * 110.574];

function segDist([px, py], [ax, ay], [bx, by]) {
  const dx = bx - ax, dy = by - ay;
  const t = dx || dy ? Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / (dx * dx + dy * dy))) : 0;
  return Math.hypot(px - (ax + t * dx), py - (ay + t * dy));
}

function inside([x, y], ring) {
  let c = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [xi, yi] = ring[i], [xj, yj] = ring[j];
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) c = !c;
  }
  return c;
}

/** Distance in km from { lat, lon } to the area's boundary; 0 if inside. */
export function distanceToAreaKm(point, area) {
  const P = proj(point.lat);
  const p = P([point.lon, point.lat]);
  let best = Infinity;
  for (const rings of area.polys) {
    const pr = rings.map((r) => r.map(P));
    if (inside(p, pr[0]) && !pr.slice(1).some((h) => inside(p, h))) return 0;
    for (const r of pr) for (let i = 1; i < r.length; i++) best = Math.min(best, segDist(p, r[i - 1], r[i]));
  }
  return best;
}

/** Nearest protected area within NEAR_PROTECTED_KM, or null. */
export function nearProtected(point, areas) {
  let hit = null;
  for (const a of areas ?? []) {
    const d = distanceToAreaKm(point, a);
    if (d <= NEAR_PROTECTED_KM && (!hit || d < hit.distanceKm)) hit = { area: a, distanceKm: d };
  }
  return hit;
}
