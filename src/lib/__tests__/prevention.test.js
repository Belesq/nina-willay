import { describe, expect, it } from 'vitest';
import { avoidRanges, preventionCard, radioScript, smsText, voiceFragments } from '../prevention.js';
import { buildA5Svg } from '../a5card.js';
import { dailySummary } from '../../engine/risk.js';
import { limaTime } from '../../engine/time.js';
import { COMMUNITIES } from '../../data/communities.js';

const NOW = limaTime('2026-12-13', 7, 0);
const SAFE = /\bsafe\b|\bsegur[oa]s?\b/i;

function weather(calm = true) {
  const hours = [];
  for (let d = -14; d <= 1; d++) {
    for (let h = 0; h < 24; h++) {
      const t = limaTime('2026-12-13', 0, 0) + d * 86400000 + h * 3600000;
      const c = calm && h >= 6 && h < 10;
      hours.push({ time: new Date(t).toISOString(), temp: 15, rh: c ? 70 : 30, wind: c ? 5 : 22, gust: 30, windDir: 90, precip: 0 });
    }
  }
  return { source: 'Open-Meteo (forecast API)', fetchedAt: new Date(NOW).toISOString(), hours };
}
const summary = (calm) => dailySummary(COMMUNITIES[0], weather(calm), 0, NOW);

describe('prevention framing', () => {
  it('keeps every demo SMS short without cutting warnings or authorization limits', () => {
    for (const community of COMMUNITIES) for (const lang of ['es', 'en']) {
      const s = { ...summary(true), community };
      const text = smsText(s, lang);
      expect(text.length).toBeLessThanOrEqual(160);
      expect(text).toContain('10-18 h');
      expect(text).toMatch(/no es permiso|not a permit/);
      expect(text).toContain('Experimental');
      const split = smsText({ ...s, windows: [{start:7,end:9},{start:10,end:12},{start:13,end:15}] }, lang);
      expect(split.length).toBeLessThanOrEqual(160);
      expect(split).toContain('06-07,09-10,12-13,15-18 h');
    }
  });
  it('computes the daytime hours to avoid', () => {
    expect(avoidRanges(summary(true))).toEqual([{ start: 10, end: 18 }]);
  });

  for (const lang of ['en', 'es']) {
    it(`puts the hours to avoid first and lowest-spread hours as information only (${lang})`, () => {
      const s = summary(true);
      const card = preventionCard(s, lang);
      expect(card.status).toMatch(lang === 'es' ? /^Evite todo uso de fuego hoy: 10:00–18:00/ : /^Avoid any fire use today: 10:00–18:00/);
      expect(card.lowest).toMatch(lang === 'es' ? /información, no autorización/ : /information, not authorization/);
      const radio = radioScript(s, lang);
      const sms = smsText(s, lang);
      for (const text of [radio, sms]) {
        const avoidAt = text.search(lang === 'es' ? /[Ee]vite|EVITE/ : /[Aa]void|AVOID/);
        const lowAt = text.search(lang === 'es' ? /menor propagación|menor avance del fuego/i : /lowest[- ]spread/i);
        expect(avoidAt).toBeGreaterThan(-1);
        expect(avoidAt).toBeLessThan(lowAt);
      }
      const all = [card.status, card.lowest, ...card.advice, radio, sms, buildA5Svg(s, lang), ...voiceFragments(s).flatMap((f) => [f.es, f.en])].join('\n');
      expect(all).not.toMatch(SAFE);
      expect(all).not.toMatch(/lower relative risk|menor riesgo relativo|postpone burning|posponga la quema/i);
    });
  }

  it('says to avoid fire all day when there are no lowest-spread hours', () => {
    const s = summary(false);
    expect(preventionCard(s, 'es').status).toBe('Evite todo uso de fuego hoy (06:00–18:00).');
    expect(smsText(s, 'en')).toContain('AVOID any fire use today');
    expect(radioScript(s, 'en')).not.toMatch(/lowest-spread hours are/);
    expect(voiceFragments(s).some((f) => f.key === 'avoid_all')).toBe(true);
  });

  it('keeps the voice fragments TEMP with no machine-translated Quechua', () => {
    for (const f of voiceFragments(summary(true))) {
      expect(f.temp).toBe(true);
      expect(f.qu).toBeNull();
    }
  });
});

describe('Quechua recording set (prevention framing)', () => {
  it('uses only catalogued keys, speaks the avoid ranges, and never the old framing', async () => {
    const { FRAGMENT_CATALOG } = await import('../../engine/messages.js');
    const keys = new Set(FRAGMENT_CATALOG.map((f) => f.key));
    expect(keys.size).toBe(FRAGMENT_CATALOG.length);
    for (const old of ['status_window', 'status_postpone', 'afternoon_rises', 'disclaimer', 'advice']) expect(keys.has(old)).toBe(false);
    for (const calm of [true, false]) {
      const s = summary(calm);
      const f = voiceFragments(s);
      expect(f.every((x) => keys.has(x.key) && x.qu === null && x.file === `/audio/${x.key}.mp3`)).toBe(true);
      expect(f.slice(-5).map((x) => x.key)).toEqual(['why_afternoon', 'if_fire', 'precautions', 'not_permit', 'closing']);
      const spoken = f.filter((x) => x.key.startsWith('hour_')).map((x) => Number(x.key.slice(5)));
      if (!f.some((x) => x.key === 'avoid_all')) expect(spoken).toEqual(avoidRanges(s).flatMap((r) => [r.start, r.end]));
      const all = f.map((x) => `${x.es} ${x.en}`).join(' ');
      expect(all).not.toMatch(/\bsafe\b|segur|posponga|menor riesgo relativo|lower relative risk/i);
    }
  });
});
