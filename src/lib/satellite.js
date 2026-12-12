// Loads satellite hotspots: src/data/firms_replay.json (real, HISTORICAL REPLAY) if Person 3 added
// it, otherwise MOCK HOTSPOTS. Same for example declarations (src/data/demo_declarations.json).
import { mockHotspotRows, mockExampleDeclarations } from '../data/mockHotspots.js';
import { COMMUNITIES } from './communities.js';
import { nearest } from './geo.js';

// import.meta.glob returns {} when the file does not exist, so the build never breaks.
const firmsFiles = import.meta.glob('../data/firms_replay.json', { eager: true, import: 'default' });
const declFiles = import.meta.glob('../data/demo_declarations.json', { eager: true, import: 'default' });

const rowsOf = (data) => (Array.isArray(data) ? data : data?.hotspots ?? data?.features?.map((f) => ({ ...f.properties, latitude: f.geometry?.coordinates?.[1], longitude: f.geometry?.coordinates?.[0] })) ?? []);

// FIRMS acq_time is UTC "HHMM" (or number like 1340).
export function normalizeHotspot(r, i) {
  const t = String(r.acq_time ?? '0000').padStart(4, '0');
  const time = r.time ?? `${r.acq_date}T${t.slice(0, 2)}:${t.slice(2, 4)}:00Z`;
  return {
    id: r.id ?? `firms-${i}`,
    lat: Number(r.latitude ?? r.lat),
    lon: Number(r.longitude ?? r.lon),
    time: new Date(time).toISOString(),
    satellite: r.satellite ?? 'unknown',
    instrument: r.instrument ?? '',
    confidence: r.confidence ?? null,
    frp: r.frp ?? null,
    authorityConfirmed: Boolean(r.authority_confirmed ?? r.authorityConfirmed),
    note: r.note ?? null,
  };
}

export function loadSatellite() {
  const firms = Object.values(firmsFiles)[0];
  if (firms) {
    const meta = Array.isArray(firms) ? {} : firms;
    const hotspots = rowsOf(firms)
      .map(normalizeHotspot)
      .filter((h) => Number.isFinite(h.lat) && Number.isFinite(h.lon) && !Number.isNaN(Date.parse(h.time)));
    const days = hotspots.map((h) => h.time.slice(0, 10)).sort();
    const range = days.length ? (days[0] === days.at(-1) ? days[0] : `${days[0]} to ${days.at(-1)}`) : 'no detections';
    return {
      kind: 'replay',
      label: `HISTORICAL REPLAY — NASA FIRMS (${range})`,
      range,
      source: meta.source ?? 'NASA FIRMS (historical replay, src/data/firms_replay.json)',
      hotspots,
    };
  }
  return {
    kind: 'mock',
    label: 'MOCK HOTSPOTS',
    source: 'Invented detections for the demo (no FIRMS file yet)',
    hotspots: mockHotspotRows().map(normalizeHotspot),
  };
}

export function loadExampleDeclarations(kind) {
  const file = Object.values(declFiles)[0];
  if (file) {
    const list = Array.isArray(file) ? file : file.declarations ?? [];
    return list
      .filter((d) => Number.isFinite(+d.lat) && Number.isFinite(+d.lon) && /^\d{4}-\d{2}-\d{2}$/.test(d.date ?? '') && +d.end > +d.start)
      .map((d, i) => {
        const near = nearest({ lat: +d.lat, lon: +d.lon }, COMMUNITIES);
        return {
          id: d.id ?? `example-${i}`,
          type: 'Planned burn',
          communityId: near?.item.id,
          communityName: near?.item.name ?? 'Unknown',
          ...d,
          lat: +d.lat, lon: +d.lon, start: +d.start, end: +d.end,
          seed: true, demo: true,
        };
      });
  }
  return kind === 'mock' ? mockExampleDeclarations() : [];
}
