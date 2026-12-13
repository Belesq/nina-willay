import { describe, expect, it } from 'vitest';
import { countsLine, compareHours, grassColor, hourData, runFire, sceneSvg, spreadProbs, compareSvg, BUBBLES } from '../explain.js';
import { fineFuelMoisture } from '../../engine/terrain.js';
import { smsShort, voiceSpanish, WHY_AFTERNOON_ES } from '../prevention.js';
import { dailySummary } from '../../engine/risk.js';
import { COMMUNITIES } from '../../data/communities.js';

const DATE = '2026-12-13';
// Lima = UTC−5: Lima hour h is UTC hour h+5.
const hours = Array.from({ length: 24 }, (_, h) => {
  const lima = (h + 19) % 24;
  const afternoon = lima >= 11 && lima <= 17;
  return { time: `${DATE}T${String(h).padStart(2, '0')}:00:00Z`, temp: afternoon ? 22 : 10, rh: afternoon ? 30 : 95, wind: afternoon ? 20 : 4, gust: afternoon ? 38 : 8, precip: 0 };
});

describe('explainer data mapping', () => {
  it('uses the real hour numbers (gust, RH, Fosberg EMC)', () => {
    const d = hourData(hours, DATE, 14);
    expect(d).toMatchObject({ hour: 14, gust: 38, rh: 30, temp: 22 });
    expect(d.emc).toBeCloseTo(fineFuelMoisture(22, 30), 1);
    expect(hourData(hours, DATE, 14 + 20)).toBeNull();
  });
  it('maps dry grass to yellow and moist grass to green', () => {
    expect(grassColor(25)).toBe('rgb(74,140,62)');
    expect(grassColor(5)).toBe('rgb(222,184,70)');
  });
  it('spreads faster uphill, with wind and with dry grass', () => {
    const dry = spreadProbs({ emc: 6, gust: 38 }, 15);
    const wet = spreadProbs({ emc: 25, gust: 8 }, 15);
    expect(dry.up).toBeGreaterThan(dry.across);
    expect(dry.across).toBeGreaterThan(dry.down);
    expect(dry.up).toBeGreaterThan(wet.up);
    expect(spreadProbs({ emc: 10, gust: 10 }, 20).up).toBeGreaterThan(spreadProbs({ emc: 10, gust: 10 }, 0).up);
  });
  it('draws the scene with the real numbers and only the steps reached', () => {
    const d = hourData(hours, DATE, 14);
    const s1 = sceneSvg(d, 1);
    expect(s1).not.toContain('ráfaga');
    const s5 = sceneSvg(d, 5, { fire: runFire(spreadProbs(d, 15)).frames.at(-1) });
    expect(s5).toContain('ráfaga 38 km/h');
    expect(s5).toContain('humedad 30 %');
    expect(s5).toContain('ILUSTRATIVO');
    expect(sceneSvg(d, 5, { lang: 'en' })).toContain('ILLUSTRATIVE');
    expect(BUBBLES.es.grass && BUBBLES.en.slope).toBeTruthy();
  });
});

describe('seeded fire automaton', () => {
  it('is deterministic for the same seed and inputs', () => {
    const p = spreadProbs({ emc: 8, gust: 30 }, 15);
    expect(runFire(p).frames).toEqual(runFire(p).frames);
    expect(runFire(p, { seed: 1 }).burned).toBe(runFire(p, { seed: 1 }).burned);
  });
  it('compares 06:00 with 14:00 using the same seed: the afternoon burns more', () => {
    const c = compareHours(hours, DATE, 15);
    expect(c.b.burned).toBeGreaterThan(c.a.burned);
    expect(c).not.toHaveProperty('ratio');
    const svg = compareSvg(c, { community: 'Calca', date: DATE });
    expect(countsLine(c)).toBe(`06:00: ${c.a.burned} de 70 cuadros · 14:00: ${c.b.burned} de 70 cuadros (ilustrativo)`);
    expect(svg).toContain(countsLine(c));
    expect(svg).not.toMatch(/veces|times more/);
    expect(svg).toMatch(/pasto seco \d+,\d %/);
    expect(compareSvg(c, { lang: 'en' })).toMatch(/dry grass \d+\.\d %/);
    expect(svg).toContain('Ilustración con datos reales de hoy');
    expect(svg).not.toMatch(/\bsegur|\bsafe/i);
  });
});

describe('SMS and voice', () => {
  const NOW = Date.parse(`${DATE}T12:00:00Z`);
  const days = Array.from({ length: 24 * 16 }, (_, i) => {
    const time = new Date(NOW - 14 * 86400000 + i * 3600000).toISOString();
    const h = (new Date(time).getUTCHours() + 19) % 24;
    return { time, temp: 22, rh: h > 10 && h < 17 ? 22 : 70, wind: h > 11 && h < 17 ? 28 : 6, gust: h > 11 && h < 17 ? 41 : 10, precip: 0 };
  });
  const s = dailySummary(COMMUNITIES[0], { hours: days }, 0, NOW);
  it('SMS keeps hours, why, not-a-permit and the /explica link in one segment', () => {
    const t = smsShort(s);
    expect(t.length).toBeLessThanOrEqual(160);
    expect(t).toMatch(/explica\?c=calca$/);
    expect(t).toMatch(/hasta \d+ km\/h/);
    expect(t).toMatch(/No es permiso para quemar/);
  });
  it('the voice text explains the afternoon', () => {
    expect(voiceSpanish(s)).toMatch(/en la tarde sube el viento/);
    void WHY_AFTERNOON_ES;
  });
});

describe('decimal separator', async () => {
  const { dec, localNum } = await import('../num.js');
  const { translate } = await import('../../i18n/index.jsx');
  it('uses a comma in Spanish and a point in English', () => {
    expect(dec(8.4, 1, 'es')).toBe('8,4');
    expect(dec(8.4, 1, 'en')).toBe('8.4');
    expect(localNum('0.71', 'es')).toBe('0,71');
    expect(localNum(17, 'es')).toBe(17);
    expect(translate('es', 'phys.step4', { emc: 8.4 })).toContain('8,4 %');
    expect(translate('en', 'phys.step4', { emc: 8.4 })).toContain('8.4%');
  });
});
