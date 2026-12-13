import { readdirSync, readFileSync, statSync } from 'node:fs';
import path from 'node:path';
import { beforeEach, describe, expect, it } from 'vitest';
import { _resetCache, AREA, CACHE_S, firmsHandler, PRODUCTS } from '../firms.js';

const KEY = 'k3y0000secret1111abcd2222efgh3333';
const CSV = 'latitude,longitude,bright_ti4,scan,track,acq_date,acq_time,satellite,instrument,confidence,version,bright_ti5,frp,daynight\n'
  + '-13.32123,-71.95678,330.1,0.4,0.4,2026-12-12,1830,N20,VIIRS,n,2.0NRT,290.2,3.1,D\n';
const ok = (body = CSV) => async () => ({ ok: true, status: 200, text: async () => body });

describe('live FIRMS proxy: the key never leaves the server', () => {
  beforeEach(() => _resetCache());

  it('uses the key only in the upstream URL and returns only lat/lon/time/confidence', async () => {
    const urls = [];
    const out = await firmsHandler({ method: 'GET' }, { key: KEY, fetchImpl: async (u) => { urls.push(u); return ok()(); }, now: () => 0 });
    expect(urls).toHaveLength(PRODUCTS.length);
    expect(urls.every((u) => u.includes(KEY) && u.includes(AREA) && u.endsWith('/2'))).toBe(true);
    expect(out.status).toBe(200);
    expect(JSON.stringify(out)).not.toContain(KEY);
    expect(Object.keys(out.body.detections[0]).sort()).toEqual(['confidence', 'lat', 'lon', 'time']);
    expect(out.body.detections[0]).toEqual({ lat: -13.3212, lon: -71.9568, time: '2026-12-12T18:30:00Z', confidence: 'n' });
    expect(out.headers['Cache-Control']).toContain(`s-maxage=${CACHE_S}`);
  });

  it('trims whitespace around the key before using it', async () => {
    const urls = [];
    await firmsHandler({ method: 'GET' }, { key: `  ${KEY}\n`, fetchImpl: async (u) => { urls.push(u); return ok()(); }, now: () => 0 });
    expect(urls.every((u) => u.includes(`/${KEY}/`))).toBe(true);
  });

  it('does not echo the key when NASA rejects it or the network fails', async () => {
    const rejected = async () => ({ ok: false, status: 401, text: async () => `Invalid MAP_KEY ${KEY}` });
    const echoed = async () => ({ ok: true, status: 200, text: async () => `Invalid MAP_KEY: ${KEY}` });
    const down = async () => { throw new Error(`connect failed for ${KEY}`); };
    for (const fetchImpl of [rejected, echoed, down]) {
      _resetCache();
      const out = await firmsHandler({ method: 'GET' }, { key: KEY, fetchImpl, now: () => 0 });
      expect(out.status).toBe(502);
      expect(out.headers['Cache-Control']).toBe('no-store');
      expect(JSON.stringify(out)).not.toContain(KEY);
    }
  });

  it('caches for 3 hours, refuses other methods and reports a missing key clearly', async () => {
    let calls = 0;
    const fetchImpl = async () => { calls++; return ok()(); };
    await firmsHandler({ method: 'GET' }, { key: KEY, fetchImpl, now: () => 0 });
    await firmsHandler({ method: 'GET' }, { key: KEY, fetchImpl, now: () => CACHE_S * 1000 - 1 });
    expect(calls).toBe(PRODUCTS.length);
    await firmsHandler({ method: 'GET' }, { key: KEY, fetchImpl, now: () => CACHE_S * 1000 + 1 });
    expect(calls).toBe(2 * PRODUCTS.length);
    expect((await firmsHandler({ method: 'POST' }, { key: KEY, fetchImpl })).status).toBe(405);
    _resetCache();
    const missing = await firmsHandler({ method: 'GET' }, { key: '', fetchImpl });
    expect(missing.status).toBe(503);
  });

  it('the browser code never references the key (no VITE_ variable, no key name in src/)', () => {
    const files = [];
    const walk = (d) => readdirSync(d).forEach((f) => { const p = path.join(d, f); statSync(p).isDirectory() ? walk(p) : files.push(p); });
    walk(path.resolve(__dirname, '../../src'));
    const offenders = files.filter((f) => /\.(js|jsx|json)$/.test(f) && /FIRMS_MAP_KEY|MAP_KEY/.test(readFileSync(f, 'utf8')));
    expect(offenders).toEqual([]);
  });
});
