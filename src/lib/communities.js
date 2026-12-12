// Communities: src/data/communities.js (Person 3) if it exists and is valid, otherwise the
// engine's built-in list (approximate district-capital coordinates).
import { COMMUNITIES as FALLBACK } from '../engine/index.js';

// import.meta.glob returns {} when the file does not exist, so the build never breaks.
const files = import.meta.glob('../data/communities.js', { eager: true });

const valid = (c) => c && typeof c.id === 'string' && typeof c.name === 'string' && Number.isFinite(+c.lat) && Number.isFinite(+c.lon);

function load() {
  const mod = Object.values(files)[0];
  const list = mod?.COMMUNITIES ?? mod?.communities ?? mod?.default;
  if (Array.isArray(list) && list.length && list.every(valid)) {
    return { fromFile: true, list: list.map((c) => ({ approx: true, ...c, lat: +c.lat, lon: +c.lon })) };
  }
  if (mod) console.warn('src/data/communities.js has no valid COMMUNITIES array; using the built-in list.');
  return { fromFile: false, list: FALLBACK };
}

const loaded = load();
export const COMMUNITIES = loaded.list;
export const COMMUNITIES_FROM_FILE = loaded.fromFile;

// "Label: https://..." -> { label, url }. Shared source of the coordinates, if any.
function parseSource(s) {
  if (!s) return null;
  const m = String(s).match(/^(.*?):\s*(https?:\/\/\S+)\s*$/);
  return m ? { label: m[1].trim(), url: m[2] } : { label: String(s), url: null };
}
const sources = [...new Set(COMMUNITIES.map((c) => c.source).filter(Boolean))];
export const COMMUNITIES_SOURCE = sources.length === 1 ? parseSource(sources[0]) : null;
