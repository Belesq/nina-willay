import { describe, expect, it } from 'vitest';
import { angstrom, angstromClass, beaufort, computeIndicators, dailyIndices, ffwi, fosbergEmc, percentileOf, vpdBand } from '../indices.js';
import { limaTime } from '../time.js';

// Hand-checked values (worked step by step, see comments).
describe('Fosberg Fire Weather Index', () => {
  it('matches a hand calculation: 30 °C (86 °F), 20 % RH, 10 mph wind', () => {
    // m = 2.22749 + 0.160107·20 − 0.01478·86 = 4.15855; x = m/30 = 0.138618
    // η = 1 − 2x + 1.5x² − 0.5x³ = 0.750254; FFWI = η·√(1+10²)/0.3002 = 25.116
    expect(fosbergEmc(86, 20)).toBeCloseTo(4.15855, 4);
    expect(ffwi(30, 20, 16.09344)).toBeCloseTo(25.116, 2);
  });
  it('uses the RH > 50 branch: 10 °C (50 °F), 60 % RH, calm', () => {
    // m = 21.0606 + 0.005565·3600 − 0.00035·60·50 − 0.483199·60 = 11.05266; η = 0.441755; FFWI = η/0.3002 = 1.4715
    expect(fosbergEmc(50, 60)).toBeCloseTo(11.05266, 4);
    expect(ffwi(10, 60, 0)).toBeCloseTo(1.4715, 3);
  });
  it('approaches 100 for bone-dry air and a 30 mph wind, and is capped at 100', () => {
    expect(ffwi(30, 0, 48.28)).toBeCloseTo(99.77, 1);
    expect(ffwi(40, 0, 120)).toBe(100);
    expect(ffwi(null, 20, 10)).toBeNull();
  });
});

describe('Ångström index, VPD bands and Beaufort', () => {
  it('computes I = RH/20 + (27 − T)/10 and its published classes', () => {
    expect(angstrom(30, 20)).toBeCloseTo(0.7, 10);
    expect(angstrom(10, 80)).toBeCloseTo(5.7, 10);
    expect(angstromClass(5.7)).toBe('unlikely');
    expect(angstromClass(4)).toBe('unfavourable');
    expect(angstromClass(2.5)).toBe('favourable');
    expect(angstromClass(2)).toBe('veryFavourable');
  });
  it('bands VPD at 1.3 and 2.7 kPa', () => {
    expect(vpdBand(1.29)).toBe('low');
    expect(vpdBand(1.3)).toBe('elevated');
    expect(vpdBand(2.7)).toBe('high');
  });
  it('maps km/h to the WMO Beaufort scale', () => {
    expect(beaufort(0.5)).toBe(0);
    expect(beaufort(38.9)).toBe(5);
    expect(beaufort(39)).toBe(6);
    expect(beaufort(118)).toBe(12);
  });
  it('percentile counts previous days strictly lower than today, skipping missing days', () => {
    expect(percentileOf(50, [10, 20, 50, 60, null])).toEqual({ pct: 50, days: 4 });
    expect(percentileOf(null, [1])).toEqual({ pct: null, days: 1 });
  });
});

function history(days, hot) {
  const hours = [];
  const start = limaTime('2026-12-13', 0, 0) - days * 86400000;
  for (let i = 0; i < (days + 1) * 24; i++) {
    const t = start + i * 3600000;
    const h = new Date(t - 5 * 3600000).getUTCHours();
    const last = i >= days * 24;
    const afternoon = h >= 12 && h < 17;
    hours.push({
      time: new Date(t).toISOString(), temp: afternoon && last && hot ? 30 : 14, rh: afternoon && last && hot ? 15 : 60,
      wind: afternoon && last && hot ? 45 : 8, gust: afternoon && last && hot ? 60 : 15, precip: 0,
      vpd: afternoon && last && hot ? 3.2 : 0.8, soil: 0.21, et0: 0.2,
    });
  }
  return hours;
}

describe('daily indices, agreement and percentiles', () => {
  const community = { id: 'calca', name: 'Calca', lat: -13.32, lon: -71.95 };
  it('counts how many of the 4 published indices are high', () => {
    const d = dailyIndices(history(3, true), '2026-12-13');
    expect(d.ffwi.high).toBe(true);
    expect(d.angstrom.value).toBeCloseTo(0.45, 2); // 15/20 + (27 − 30)/10
    expect(d.vpd.band).toBe('high');
    expect(d.gust.beaufort).toBe(7);
    expect(d.agreement).toEqual({ high: 4, of: 4, available: 4 });
    expect(dailyIndices(history(3, false), '2026-12-13').agreement.high).toBe(0);
  });
  it('puts a hot, dry, windy afternoon above all of the previous 30 calm days', () => {
    const h = history(31, true);
    const r = computeIndicators(community, { hours: h, history: h }, limaTime('2026-12-13', 18, 0));
    expect(r.percentile.ffwi).toEqual({ pct: 100, days: 30 });
    expect(r.percentile.v01.pct).toBe(100);
    expect(r.water.soil).toBe(0.21);
    expect(r.water.et0MinusRain).toBeCloseTo(33.6, 1); // 7 days × 24 h × 0.2 mm, no rain
  });
});
