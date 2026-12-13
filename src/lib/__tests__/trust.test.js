import { describe, expect, it } from 'vitest';
import { compareDay, spans, verifyDays, yesterdayText, GUST_TOL_KMH, RH_TOL_PP } from '../yesterday.js';
import { similarDay, similarText } from '../similar.js';
import data from '../../data/similar_days.json' with { type: 'json' };
import { COMMUNITIES } from '../../data/communities.js';
import { radioScript, whyLine } from '../prevention.js';
import { dailySummary } from '../../engine/risk.js';

const base = { gust: 30, rh: 30, allDay: false, avoid: [11, 12, 13, 14, 15, 16] };

describe('did we get yesterday right (pre-registered thresholds)', () => {
  it('uses exactly the registered tolerances, inclusive', () => {
    expect(GUST_TOL_KMH).toBe(10);
    expect(RH_TOL_PP).toBe(10);
    expect(compareDay(base, { ...base, gust: 40 }).gust.hit).toBe(true);
    expect(compareDay(base, { ...base, gust: 41 }).gust.hit).toBe(false);
    expect(compareDay(base, { ...base, rh: 19 }).rh.hit).toBe(false);
  });
  it('avoid hours: Jaccard ≥ 0.5, "all day" handled on both sides', () => {
    expect(compareDay(base, { ...base, avoid: [11, 12, 13] }).avoid).toMatchObject({ jaccard: 0.5, hit: true });
    expect(compareDay(base, { ...base, avoid: [17] }).avoid.hit).toBe(false);
    expect(compareDay({ ...base, allDay: true }, { ...base, allDay: true }).avoid.hit).toBe(true);
    expect(spans([11, 12, 13, 16])).toBe('11–14, 16–17');
  });
  it('a day is ✔ only if all three hit; the text names the miss and keeps misses in the record', () => {
    const y = { date: '2026-12-12', ...compareDay(base, { ...base, gust: 60 }) };
    expect(y.hit).toBe(false);
    const txt = yesterdayText({ yesterday: y, hits: 7, total: 30 }, 'es');
    expect(txt).toMatch(/Anunciamos ráfagas de 30 km\/h.*pasó 60 km\/h.*✘ \(falló: ráfaga\)\. Récord: 7 de 30 días \(fallos incluidos\)/);
    expect(txt).not.toMatch(/segur/i);
  });
  it('verifyDays prefers the stored 05:00 forecast and rebuilds the rest', () => {
    const c = COMMUNITIES[0];
    const mk = (startMs, n, f) => Array.from({ length: n }, (_, i) => { const time = new Date(startMs + i * 3600000).toISOString(); return { time, temp: 15, rh: 40, wind: 10, gust: f(time), precip: 0 }; });
    const start = Date.parse('2026-12-09T05:00:00Z');
    const history = mk(start, 24 * 4, () => 30);
    const prev1 = mk(start, 24 * 4, () => 25);
    const r = verifyDays(c, { history, prev1, stored: { '2026-12-11': { gust: 70, rh: 30, allDay: true, avoid: [] } } }, '2026-12-13', 3);
    expect(r.days.map((d) => [d.date, d.how])).toEqual([['2026-12-10', 'reconstructed'], ['2026-12-11', 'stored'], ['2026-12-12', 'reconstructed']]);
    expect(r.days.find((d) => d.date === '2026-12-11').gust.hit).toBe(false);
    expect(r.total).toBe(3);
  });
});

describe('a similar day', () => {
  it('finds the nearest day in standardized feature space and never the same date', () => {
    const row = data.communities.calca[100];
    const f = Object.fromEntries(data.features.map((n, k) => [n, row[1 + k]]));
    expect(similarDay('calca', f, data).date).toBe(row[0]);
    expect(similarDay('calca', f, data, row[0]).date).not.toBe(row[0]);
    expect(similarText({ date: '2024-09-05', detections: 3 }, 'es')).toBe('Un día parecido: el 5 de septiembre de 2024, con un clima parecido, el satélite vio 3 fuegos a menos de 10 km.');
    expect(similarText({ date: '2024-09-05', detections: 1 }, 'es')).toMatch(/1 fuego a/);
  });
});

describe('why line is in the radio script too', () => {
  it('same peak numbers', () => {
    const NOW = Date.parse('2026-12-13T10:00:00Z');
    const hours = Array.from({ length: 24 * 16 }, (_, i) => {
      const time = new Date(NOW - 14 * 86400000 + i * 3600000).toISOString();
      const h = (new Date(time).getUTCHours() + 19) % 24;
      return { time, temp: 20, rh: h > 10 && h < 17 ? 22 : 70, wind: h > 11 && h < 17 ? 28 : 6, gust: h > 11 && h < 17 ? 41 : 10, precip: 0 };
    });
    const s = dailySummary(COMMUNITIES[0], { hours }, 0, NOW);
    expect(radioScript(s, 'es')).toContain(whyLine(s, 'es'));
  });
});

describe('the why line explains the hours to avoid', () => {
  it('its hour is one of the avoid hours whenever there are any', async () => {
    const { whyFacts, avoidRanges, avoidAllDay } = await import('../prevention.js');
    const NOW = Date.parse('2026-12-13T10:00:00Z');
    for (const windyAt of [10, 14, 17]) {
      const hours = Array.from({ length: 24 * 16 }, (_, i) => {
        const time = new Date(NOW - 14 * 86400000 + i * 3600000).toISOString();
        const h = (new Date(time).getUTCHours() + 19) % 24;
        return { time, temp: 18, rh: 45, wind: h === windyAt ? 30 : 5, gust: h === windyAt ? 50 : 8, precip: 0 };
      });
      const s = dailySummary(COMMUNITIES[0], { hours }, 0, NOW);
      const f = whyFacts(s);
      if (!avoidAllDay(s) && avoidRanges(s).length) {
        const avoid = avoidRanges(s).flatMap((r) => Array.from({ length: r.end - r.start }, (_, i) => r.start + i));
        expect(avoid).toContain(f.hour);
      }
    }
  });
});
