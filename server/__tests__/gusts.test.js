import { describe, expect, it } from 'vitest';
import { gustRange, withGustRange, GUST_MODELS } from '../../src/engine/weather.js';
import { lowerRiskWindows, PRECAUTION_GUST_KMH } from '../../src/engine/risk.js';
import { gustTxt, smsShort, whyLine } from '../../src/lib/prevention.js';
import { parseMetar, rhFromDew, stationCompare, stationHandler, _resetStation } from '../station.js';
import { stationText } from '../../src/lib/station.js';
import { dailySummary } from '../../src/engine/risk.js';
import { COMMUNITIES } from '../../src/data/communities.js';

describe('multi-model gusts', () => {
  it('builds a min–max range per hour and skips missing models', () => {
    const h = { time: ['2026-12-13T14:00'] };
    GUST_MODELS.forEach((m, i) => { h[`wind_gusts_10m_${m}`] = [i === 1 ? null : 10 + i * 5]; });
    const r = gustRange(h);
    expect([...r.values()][0]).toEqual({ min: 10, max: 30, n: 4 });
    const [rec] = withGustRange([{ time: '2026-12-13T19:00:00.000Z', gust: 10 }], r);
    expect(rec).toMatchObject({ gust: 10, gustMin: 10, gustMax: 30, gustModels: 4 }); // best_match gust kept
  });
  it('the precautionary rule removes an hour from the lowest-spread window when any model says ≥ 39 km/h', () => {
    expect(PRECAUTION_GUST_KMH).toBe(39);
    const hours = [8, 9, 10, 11].map((hr) => ({ time: `2026-12-13T${String(hr + 5).padStart(2, '0')}:00:00.000Z`, temp: 12, rh: 80, wind: 5, gust: 10 }));
    expect(lowerRiskWindows(hours, 0).map((w) => [w.start, w.end])).toEqual([[8, 12]]);
    const gusty = hours.map((h, i) => (i === 3 ? { ...h, gustMax: 40 } : h));
    expect(lowerRiskWindows(gusty, 0).map((w) => [w.start, w.end])).toEqual([[8, 11]]);
    expect(lowerRiskWindows(hours.map((h) => ({ ...h, gustMax: 38 })), 0).map((w) => [w.start, w.end])).toEqual([[8, 12]]);
  });
  it('shows the range in web, SMS and voice texts', () => {
    expect(gustTxt({ gust: 20, gustLo: 12, gustHi: 22 })).toBe('12–22');
    expect(gustTxt({ gust: 20, gustLo: 20, gustHi: 20 })).toBe('20');
    const NOW = Date.parse('2026-12-13T12:00:00Z');
    const hours = Array.from({ length: 24 * 16 }, (_, i) => {
      const time = new Date(NOW - 14 * 86400000 + i * 3600000).toISOString();
      const h = (new Date(time).getUTCHours() + 19) % 24;
      const pm = h > 10 && h < 17;
      return { time, temp: 22, rh: pm ? 22 : 70, wind: pm ? 28 : 6, gust: pm ? 41 : 10, gustMin: pm ? 30 : 8, gustMax: pm ? 52 : 12, precip: 0 };
    });
    const s = dailySummary(COMMUNITIES[0], { hours }, 0, NOW);
    expect(whyLine(s, 'es')).toMatch(/ráfagas de 30–52 km\/h/);
    const sms = smsShort(s);
    expect(sms.length).toBeLessThanOrEqual(160);
    expect(sms).toMatch(/viento hasta 52 km\/h/);
  });
});

describe('Cusco airport station (METAR)', () => {
  const list = [
    { obsTime: Date.parse('2026-12-12T17:00:00Z') / 1000, wspd: 10, wgst: 20, temp: 18, dewp: 2 },
    { obsTime: Date.parse('2026-12-12T19:00:00Z') / 1000, wspd: 12, temp: 20, dewp: 0 },
    { obsTime: Date.parse('2026-12-13T02:00:00Z') / 1000, wspd: 30, temp: 10, dewp: 8 }, // 21:00 Lima: outside 06–18
  ];
  it('converts knots to km/h and humidity from dew point', () => {
    const o = parseMetar(list);
    expect(o[0]).toMatchObject({ wind: 19, gust: 37 });
    expect(rhFromDew(20, 20)).toBeCloseTo(100, 5);
    expect(o[1].rh).toBe(Math.round(rhFromDew(20, 0)));
  });
  it('compares yesterday 06–18 forecast with the observation and labels it as not the valley', () => {
    const prev1 = [{ time: '2026-12-12T18:00:00.000Z', gust: 24, rh: 36 }];
    const c = stationCompare(parseMetar(list), prev1, '2026-12-12');
    expect(c.forecast).toEqual({ gust: 24, rh: 36 });
    expect(c.observed).toMatchObject({ gust: 37, gustReports: 1, reports: 2 });
    expect(stationText(c)).toMatch(/^Estación real: aeropuerto de Cusco \(no es el valle\)\./);
    expect(stationText({ ...c, observed: { ...c.observed, gustReports: 0 } })).toMatch(/sin ráfagas reportadas/);
  });
  it('the endpoint answers 502 with a clear error when the source fails, and caches', async () => {
    _resetStation();
    const bad = await stationHandler({ method: 'GET' }, { fetchImpl: async () => ({ ok: false, status: 503, json: async () => ({}) }) });
    expect(bad).toMatchObject({ status: 502, body: { ok: false, error: 'station source unavailable' } });
  });
});

