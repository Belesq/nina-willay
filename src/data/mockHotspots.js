// MOCK HOTSPOTS — invented satellite detections used only until Person 3 adds
// src/data/firms_replay.json (real NASA FIRMS historical replay). Placed near the 5 demo
// communities, dated "yesterday" so they always fall inside a recent window.
// Fields follow the NASA FIRMS CSV/JSON names so the same normalizer handles both.
// Also exports EXAMPLE declarations (DEMO) so the cross-check shows both cases.

const BASE = {
  calca: [-13.3226, -71.9567],
  pisac: [-13.4236, -71.8506],
  urubamba: [-13.3047, -72.1158],
  ollantaytambo: [-13.2583, -72.2633],
  chinchero: [-13.3925, -72.0486],
};

const ymd = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

function yesterday() {
  const d = new Date();
  d.setDate(d.getDate() - 1);
  d.setHours(0, 0, 0, 0);
  return d;
}

// local hour:minute yesterday → FIRMS-style UTC acq_date / acq_time ("HHMM")
function acq(h, m) {
  const d = yesterday();
  d.setHours(h, m, 0, 0);
  const iso = d.toISOString();
  return { acq_date: iso.slice(0, 10), acq_time: iso.slice(11, 13) + iso.slice(14, 16) };
}

const at = (id, dLat, dLon) => ({ latitude: +(BASE[id][0] + dLat).toFixed(4), longitude: +(BASE[id][1] + dLon).toFixed(4) });

export function mockHotspotRows() {
  return [
    { id: 'mock-1', ...at('calca', 0.012, 0.01), ...acq(10, 40), satellite: 'N', instrument: 'VIIRS', confidence: 'n', frp: 3.1 },
    { id: 'mock-2', ...at('calca', 0.0135, 0.0105), ...acq(11, 5), satellite: 'N20', instrument: 'VIIRS', confidence: 'n', frp: 2.4 },
    { id: 'mock-3', ...at('pisac', -0.015, 0.02), ...acq(13, 30), satellite: 'N', instrument: 'VIIRS', confidence: 'l', frp: 1.8 },
    { id: 'mock-4', ...at('urubamba', 0.02, -0.01), ...acq(14, 5), satellite: 'N20', instrument: 'VIIRS', confidence: 'n', frp: 5.6 },
    { id: 'mock-5', ...at('urubamba', 0.0225, -0.0095), ...acq(14, 30), satellite: 'N', instrument: 'VIIRS', confidence: 'h', frp: 7.9 },
    { id: 'mock-6', ...at('ollantaytambo', -0.01, 0.015), ...acq(15, 10), satellite: 'Aqua', instrument: 'MODIS', confidence: 72, frp: 9.2, authority_confirmed: true, note: 'MOCK: local brigade report' },
    { id: 'mock-7', ...at('chinchero', 0.01, 0.01), ...acq(9, 20), satellite: 'N', instrument: 'VIIRS', confidence: 'n', frp: 1.2 },
  ];
}

export function mockExampleDeclarations() {
  const date = ymd(yesterday());
  return [
    { id: 'example-calca', seed: true, demo: true, lat: BASE.calca[0] + 0.006, lon: BASE.calca[1] + 0.004, communityId: 'calca', communityName: 'Calca', date, start: 10, end: 12, type: 'Pasture renewal' },
    { id: 'example-chinchero', seed: true, demo: true, lat: BASE.chinchero[0] + 0.005, lon: BASE.chinchero[1] + 0.004, communityId: 'chinchero', communityName: 'Chinchero', date, start: 8, end: 10, type: 'Crop residue' },
  ];
}
