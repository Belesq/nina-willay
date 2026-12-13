// Live NASA FIRMS proxy. The MAP_KEY stays on the server: it is read from the environment, used only to
// build the upstream URL, and never returned, logged or echoed (errors are generic).
const FIRMS = 'https://firms.modaps.eosdis.nasa.gov/api/area/csv';
export const AREA = '-72.4,-13.6,-71.7,-13.1'; // same valley bbox as the historical replay
export const PRODUCTS = ['VIIRS_SNPP_NRT', 'VIIRS_NOAA20_NRT', 'VIIRS_NOAA21_NRT'];
export const DAYS = 2;
export const CACHE_S = 3 * 3600;

let memo = null; // { at, body } warm-instance cache; the CDN also caches for CACHE_S

function parse(csv) {
  const [header, ...lines] = csv.trim().split(/\r?\n/);
  const cols = header.split(',');
  if (!['latitude', 'longitude', 'acq_date', 'acq_time', 'confidence'].every((c) => cols.includes(c))) throw new Error('bad header');
  return lines.filter(Boolean).map((l) => {
    const v = Object.fromEntries(l.split(',').map((x, i) => [cols[i], x.trim()]));
    const t = v.acq_time.padStart(4, '0');
    return {
      lat: Number(Number(v.latitude).toFixed(4)),
      lon: Number(Number(v.longitude).toFixed(4)),
      time: `${v.acq_date}T${t.slice(0, 2)}:${t.slice(2)}:00Z`,
      confidence: v.confidence,
    };
  }).filter((d) => Number.isFinite(d.lat) && Number.isFinite(d.lon) && /^[lnh]$/.test(d.confidence));
}

/** Framework-free handler: { method } + deps { key, fetchImpl, now } → { status, headers, body }. */
export async function firmsHandler(req, { key: rawKey = process.env.FIRMS_MAP_KEY, fetchImpl = fetch, now = Date.now } = {}) {
  const key = (rawKey ?? '').trim(); // values pasted into dashboards often carry a trailing newline
  const headers = { 'Cache-Control': `public, s-maxage=${CACHE_S}, stale-while-revalidate=600` };
  if (req.method !== 'GET') return { status: 405, headers: { 'Cache-Control': 'no-store' }, body: { ok: false, error: 'method not allowed' } };
  if (memo && now() - memo.at < CACHE_S * 1000) return { status: 200, headers, body: memo.body };
  if (!key) return { status: 503, headers: { 'Cache-Control': 'no-store' }, body: { ok: false, error: 'live satellite data not configured' } };
  try {
    const lists = await Promise.all(PRODUCTS.map(async (p) => {
      const res = await fetchImpl(`${FIRMS}/${encodeURIComponent(key)}/${p}/${AREA}/${DAYS}`, { signal: AbortSignal.timeout(20000) });
      const text = await res.text();
      if (!res.ok || !text.startsWith('latitude')) throw new Error('upstream');
      return parse(text);
    }));
    const detections = lists.flat().sort((a, b) => a.time.localeCompare(b.time));
    const body = { ok: true, source: 'NASA FIRMS VIIRS NRT (SNPP, NOAA-20, NOAA-21)', fetchedAt: new Date(now()).toISOString(), days: DAYS, bbox: AREA, detections };
    memo = { at: now(), body };
    return { status: 200, headers, body };
  } catch {
    return { status: 502, headers: { 'Cache-Control': 'no-store' }, body: { ok: false, error: 'NASA FIRMS did not answer or rejected the request' } };
  }
}
export const _resetCache = () => { memo = null; };
