import { describe, expect, it } from 'vitest';
import { formatReport, todaySummary } from '../report.js';
import { limaTime } from '../../src/engine/time.js';

const NOW = limaTime('2026-12-13', 7, 0);
function weather() {
  const hours = [];
  for (let d = -14; d <= 1; d++) for (let h = 0; h < 24; h++) {
    const t = limaTime('2026-12-13', 0, 0) + d * 86400000 + h * 3600000;
    hours.push({ time: new Date(t).toISOString(), temp: 15, rh: 30, wind: 22, gust: 30, windDir: 90, precip: 0 });
  }
  return { source: 'Open-Meteo (forecast API)', fetchedAt: new Date(NOW - 3 * 3600e3).toISOString(), hours };
}
const fail = async () => { throw new Error('source down'); };

describe('resilience: last saved weather when the public source fails', () => {
  it('uses the saved copy (≤48 h) and says when it is from', async () => {
    const store = { lastWeather: async () => ({ savedAt: NOW - 3 * 3600e3, weather: weather() }), saveWeather: async () => {} };
    const s = await todaySummary('calca', { fetchImpl: fail, now: NOW, store });
    expect(s.savedAt).toBe(NOW - 3 * 3600e3);
    expect(formatReport(s, 'es')).toMatch(/Datos guardados de \d\d:\d\d \(la fuente pública no responde ahora\)/);
  });
  it('still fails clearly when there is no saved copy or it is older than 48 h', async () => {
    await expect(todaySummary('calca', { fetchImpl: fail, now: NOW, store: { lastWeather: async () => null } })).rejects.toThrow();
    await expect(todaySummary('calca', { fetchImpl: fail, now: NOW, store: { lastWeather: async () => ({ savedAt: NOW - 50 * 3600e3, weather: weather() }) } })).rejects.toThrow();
  });
});
