import { describe, expect, it, vi } from 'vitest';
import { explainPng, explainUrl, renderPng, sendExplain } from '../explainPng.js';

const DATE = '2026-12-13';
const hours = Array.from({ length: 24 }, (_, h) => {
  const lima = (h + 19) % 24;
  const pm = lima >= 11 && lima <= 17;
  return { time: `${DATE}T${String(h).padStart(2, '0')}:00:00Z`, temp: pm ? 22 : 10, rh: pm ? 30 : 95, wind: pm ? 20 : 4, gust: pm ? 38 : 8, precip: 0 };
});
const summary = { date: DATE, hours, slopeDeg: 15, community: { id: 'calca', name: 'Calca' }, windows: [{ start: 6, end: 11 }], postpone: false, peak: { hour: 14, level: 'High', wind: 20, rh: 30 } };

describe('Telegram explainer PNG', () => {
  it('renders a PNG from the SVG with bundled fonts and no network', () => {
    const spy = vi.spyOn(globalThis, 'fetch').mockImplementation(() => { throw new Error('network used'); });
    const png = explainPng(summary);
    expect(png[0]).toBe(0x89);
    expect(Buffer.from(png.subarray(1, 4)).toString()).toBe('PNG');
    expect(png.length).toBeGreaterThan(5000);
    const dv = new DataView(png.buffer, png.byteOffset);
    expect([dv.getUint32(16), dv.getUint32(20)]).toEqual([1080, 1350]); // phone-sized poster
    expect(spy).not.toHaveBeenCalled();
    spy.mockRestore();
    expect(renderPng('<svg xmlns="http://www.w3.org/2000/svg" width="10" height="10"/>').length).toBeGreaterThan(50);
  });
  it('sends the photo with the caption and a "▶ Ver por qué" URL button to /explica', async () => {
    const calls = [];
    const tg = async (method, payload) => { calls.push({ method, payload }); return { ok: true }; };
    expect(await sendExplain(tg, 42, summary)).toBe(true);
    expect(calls[0].method).toBe('sendPhoto');
    expect(calls[0].payload.caption).toMatch(/^Ilustración con datos reales de hoy\n06:00: \d+ de 70 cuadros · 14:00: \d+ de 70 cuadros \(ilustrativo\)$/);
    expect(calls[0].payload.reply_markup.inline_keyboard[0][0]).toEqual({ text: '▶ Ver por qué', url: explainUrl('calca') });
    expect(explainUrl('calca')).toMatch(/\/explica\?c=calca$/);
  });
  it('skips without throwing when hours are missing', async () => {
    const tg = vi.fn();
    expect(await sendExplain(tg, 42, { ...summary, hours: [] })).toBe(false);
    expect(tg).not.toHaveBeenCalled();
  });
});

describe('poster v2', async () => {
  const { posterHeadline, posterSvg, wrap } = await import('../../src/lib/poster.js');
  const { compareHours } = await import('../../src/lib/explain.js');
  it('says what to do in big letters, both counts, pictograms and the disclaimer', () => {
    const s = { ...summary, windows: [{ start: 6, end: 11 }], postpone: false, peak: { hour: 14, level: 'High' } };
    expect(posterHeadline(s)).toBe('EVITE EL FUEGO 11–18 h');
    expect(posterHeadline({ ...s, postpone: true })).toBe('HOY EVITE TODO USO DE FUEGO');
    expect(posterHeadline({ ...s, windows: [{ start: 6, end: 18 }] })).toMatch(/^PELIGRO BAJO HOY/);
    const svg = posterSvg(s, compareHours(hours, DATE, 15), 'es');
    expect(svg).toMatch(/06:00: \d+ de 70 cuadros · 14:00: \d+ de 70 cuadros \(ilustrativo\)/);
    expect(svg).toContain('Nunca deje el');
    expect(svg).toContain('No garantiza seguridad');
    expect(svg).toContain('no es un permiso');
    expect(svg).not.toMatch(/veces más|\bseguro\b/);
    expect(wrap('a bb ccc dddd', 6)).toEqual(['a bb', 'ccc', 'dddd']);
  });
});
