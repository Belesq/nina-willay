import { describe, expect, it } from 'vitest';
import { afternoonFuelMoisture, fetchSlope, fineFuelMoisture, grid3x3, hornSlope, slopeSpreadFactor } from '../terrain.js';
import { fosbergEmc } from '../indices.js';
import { limaDateStr, limaHour } from '../time.js';

describe('slope (Horn 1981) and McArthur slope factor', () => {
  it('is 0° on flat ground', () => {
    expect(hornSlope(Array(9).fill(3000))).toBe(0);
  });
  it('matches a hand calculation on a plane rising 9 m per 90 m to the east (45°)', () => {
    // rows NW→SE; each column 90 m apart; east column +90 m → dz/dx = 1 → 45°
    const z = [0, 90, 180, 0, 90, 180, 0, 90, 180];
    expect(hornSlope(z)).toBeCloseTo(45, 10);
  });
  it('matches atan(10/90) for a plane rising 10 m per cell to the north (6.34°)', () => {
    const z = [20, 20, 20, 10, 10, 10, 0, 0, 0];
    expect(hornSlope(z)).toBeCloseTo((Math.atan(10 / 90) * 180) / Math.PI, 10);
  });
  it('returns null for missing samples', () => {
    expect(hornSlope([1, 2, 3])).toBeNull();
    expect(hornSlope([0, 0, 0, 0, null, 0, 0, 0, 0])).toBeNull();
  });
  it('doubles the spread factor every 10°', () => {
    expect(slopeSpreadFactor(0)).toBe(1);
    expect(slopeSpreadFactor(10)).toBe(2);
    expect(slopeSpreadFactor(20)).toBe(4);
  });
  it('places 9 samples 90 m apart around the point', () => {
    const g = grid3x3(-13.32, -71.95);
    expect(g).toHaveLength(9);
    expect(g[4]).toEqual({ lat: -13.32, lon: -71.95 });
    expect((g[1].lat - g[4].lat) * 111320).toBeCloseTo(90, 6);
  });
  it('fetches elevations and reports a clear error', async () => {
    let url = '';
    const ok = async (u) => { url = u; return { ok: true, json: async () => ({ elevation: [20, 20, 20, 10, 10, 10, 0, 0, 0] }) }; };
    const r = await fetchSlope(-13.32, -71.95, ok);
    expect(url).toContain('api.open-meteo.com/v1/elevation');
    expect(r.slope).toBeCloseTo(6.34, 2);
    expect(r.elevation).toBe(10);
    await expect(fetchSlope(0, 0, async () => ({ ok: false, status: 500 }))).rejects.toThrow('elevation request failed (500)');
  });
});

describe('fine dead fuel moisture (Fosberg EMC)', () => {
  it('equals the Fosberg EMC with °C converted to °F (hand check: 30 °C, 20 % → 4.16 %)', () => {
    expect(fineFuelMoisture(30, 20)).toBeCloseTo(fosbergEmc(86, 20), 12);
    expect(fineFuelMoisture(30, 20)).toBeCloseTo(4.15855, 4);
    expect(fineFuelMoisture(null, 20)).toBeNull();
  });
  it('takes the afternoon minimum (12–17 h Lima)', () => {
    const at = (h) => new Date(Date.parse(`2026-12-13T${String(h).padStart(2, '0')}:00:00-05:00`)).toISOString();
    const hours = [{ time: at(9), temp: 30, rh: 5 }, { time: at(13), temp: 20, rh: 40 }, { time: at(15), temp: 25, rh: 25 }, { time: at(18), temp: 30, rh: 5 }];
    const r = afternoonFuelMoisture(hours, '2026-12-13', limaDateStr, limaHour);
    expect(r.hour).toBe(15);
    expect(r.value).toBeCloseTo(fineFuelMoisture(25, 25), 12);
  });
});
