import QRCode from 'qrcode';
import { describe, expect, it } from 'vitest';
import { buildA5Svg } from '../a5card.js';
import { dailySummary } from '../../engine/risk.js';
import { COMMUNITIES } from '../../data/communities.js';

const s = dailySummary(COMMUNITIES[0], { source: 't', fetchedAt: '2026-12-13T10:00:00Z', hours: [] }, 0);
const qr = (() => { const m = QRCode.create('https://t.me/NinaWillayBot', { errorCorrectionLevel: 'M' }).modules; return { size: m.size, data: Array.from(m.data) }; })();

describe('A5 card contact line and QR', () => {
  it('adds the Telegram line in both languages and a QR inside the A5 page', () => {
    const es = buildA5Svg(s, 'es', { bot: 'NinaWillayBot', qr });
    const en = buildA5Svg(s, 'en', { bot: 'NinaWillayBot', qr });
    expect(es).toContain('Consultas: Telegram @NinaWillayBot → /calca');
    expect(en).toContain('Questions: Telegram @NinaWillayBot → /calca');
    for (const svg of [es, en]) {
      expect(svg).toContain('viewBox="0 0 148 210"');
      const nums = [...svg.matchAll(/M(\d+\.\d+) (\d+\.\d+)h/g)].map((m) => [Number(m[1]), Number(m[2])]);
      expect(nums.length).toBeGreaterThan(50);
      expect(Math.max(...nums.map((n) => n[0]))).toBeLessThan(138.5);
      expect(Math.max(...nums.map((n) => n[1]))).toBeLessThan(193);
      expect(svg).not.toMatch(/\bsafe\b|segur[oa]\b/i);
    }
  });
  it('is unchanged without a bot', () => {
    expect(buildA5Svg(s, 'es')).not.toContain('Telegram @');
  });
});
