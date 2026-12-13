import { describe, expect, it } from 'vitest';
import { featuresFor, predictV03 } from '../v03.js';
import { ffwi } from '../indices.js';
import model from '../model_v03.json';

const at = (date, h) => new Date(Date.parse(`${date}T${String(h).padStart(2, '0')}:00:00-05:00`)).toISOString();
function day(date, over = {}) {
  return Array.from({ length: 24 }, (_, h) => ({ time: at(date, h), temp: 12, rh: 60, wind: 5, gust: 10, precip: 0, vpd: 0.5, ...(over[h] ?? {}) }));
}

describe('v0.3 features (pre-registered definitions)', () => {
  it('uses 12–17 h for FFWI and VPD, 06–17 h for min RH and max gust', () => {
    const hours = [...day('2026-10-05'), ...day('2026-10-06', { 14: { temp: 25, rh: 20, wind: 20, vpd: 2.5 }, 7: { rh: 30, gust: 50 }, 20: { rh: 5, gust: 90, vpd: 9 } })];
    const f = featuresFor(hours, '2026-10-06', Date.parse('2026-10-05T00:00:00-05:00'));
    expect(f.ffwi_pm).toBeCloseTo(ffwi(25, 20, 20), 10);
    expect(f.vpd_pm).toBe(2.5); // 20:00 is outside 12–17
    expect(f.rh_min).toBe(20);  // 14:00 (20) < 07:00 (30); 20:00 (5) is outside 06–17
    expect(f.gust_max).toBe(50); // 20:00 gust excluded
  });
  it('counts whole days since the last hour with ≥ 1 mm before noon, capped at 60', () => {
    const hours = [...day('2026-10-01', { 18: { precip: 1 } }), ...day('2026-10-02'), ...day('2026-10-03', { 13: { precip: 5 } }), ...day('2026-10-04')];
    // 4 Oct: last rain before noon is 3 Oct 13:00 (23 h) → 0. 3 Oct: 13:00 is after noon, so last is 1 Oct 18:00 (1.75 d) → 1.
    expect(featuresFor(hours, '2026-10-04', Date.parse('2026-10-01T00:00:00-05:00')).dry_days).toBe(0);
    expect(featuresFor(hours, '2026-10-03', Date.parse('2026-10-01T00:00:00-05:00')).dry_days).toBe(1);
    const dry = day('2026-10-04');
    expect(featuresFor(dry, '2026-10-04', Date.parse('2026-07-01T00:00:00-05:00')).dry_days).toBe(60);
  });
  it('returns null features when inputs are missing, and then no prediction', () => {
    const f = featuresFor(day('2026-10-06', { 13: { vpd: null } }), '2026-10-06', 0);
    expect(f.vpd_pm).toBeNull();
    expect(predictV03(model, f)).toBeNull();
  });
  it('predicts the logistic of the standardized linear score (hand check at the training mean)', () => {
    const atMean = Object.fromEntries(model.features.map((k, i) => [k, model.mean[i]]));
    expect(predictV03(model, atMean)).toBeCloseTo(1 / (1 + Math.exp(-model.intercept)), 10);
    const drier = { ...atMean, rh_min: model.mean[1] - model.sd[1] };
    // one SD lower minimum RH raises the score by −coef_rh
    expect(predictV03(model, drier)).toBeCloseTo(1 / (1 + Math.exp(-(model.intercept - model.coef[1]))), 10);
  });
});
