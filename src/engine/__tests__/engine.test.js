import { afterEach, describe, expect, it, vi } from 'vitest';
import { fetchHourly } from '../weather.js';
import { dailySummary, daysSinceRain, hourlyRisk, lowerRiskWindows } from '../risk.js';
import { crossCheck } from '../verify.js';
import { posterior } from '../bayes.js';
import { createRunCycle } from '../agents.js';
import { buildCard } from '../messages.js';
import { limaDay, limaTime } from '../time.js';

const community = { id: 'calca', name: 'Calca', lat: -13.3226, lon: -71.9567, approx: true };
// Lima wall-clock hour on today (+ dayOffset), so tests pass in any timezone (including CI in UTC).
function localHour(dayOffset, hour, values = {}) {
  return { time: new Date(limaTime(limaDay(dayOffset), hour)).toISOString(), temp: 12, rh: 80, wind: 5, gust: 8, precip: 0, ...values };
}
afterEach(() => vi.restoreAllMocks());

describe('risk contract', () => {
  it('returns every summary field consumed by the UI for today and forecast days', () => {
    const weather = { source: 'test source', fetchedAt: '2026-12-12T12:00:00.000Z', hours: [localHour(0, 6), localHour(0, 7), localHour(1, 6)] };
    const today = dailySummary(community, weather);
    const tomorrow = dailySummary(community, weather, 1);

    expect(today).toMatchObject({ community, dayOffset: 0, isForecast: false, isDemo: false, source: weather.source, fetchedAt: weather.fetchedAt });
    expect(today).toHaveProperty('afternoon.morningAvg');
    expect(today).toHaveProperty('afternoon.afternoonAvg');
    expect(today).toHaveProperty('afternoon.rises');
    expect(today).toHaveProperty('daylight.maxWind');
    expect(today).toHaveProperty('daylight.minRh');
    expect(today).toHaveProperty('hours.0.risk.components.wind');
    expect(today.windows[0]).toHaveProperty('start');
    expect(today.windows[0]).toHaveProperty('end');
    expect(today.windows[0]).toHaveProperty('maxScore');
    expect(tomorrow).toMatchObject({ dayOffset: 1, isForecast: true });
    expect(tomorrow.hours).toHaveLength(1);
  });

  it('excludes hours with missing risk inputs and returns stable reason fields', () => {
    const risk = hourlyRisk(localHour(0, 8, { rh: null }), 3);
    expect(risk).toMatchObject({ score: null, level: 'Unknown', missing: ['relative humidity'] });
    expect(risk.components).toHaveProperty('humidity', null);
    expect(lowerRiskWindows([localHour(0, 8, { wind: null }), localHour(0, 9)], 3)).toEqual([]);
  });

  it('forms only contiguous windows of at least two hours between 06:00 and 17:00', () => {
    const hours = Array.from({ length: 13 }, (_, i) => localHour(0, i + 5)); // 05:00–17:00
    expect(lowerRiskWindows(hours, 2)).toEqual([{ start: 6, end: 17, maxScore: 17 }]);
    expect(lowerRiskWindows([localHour(0, 6)], 2)).toEqual([]);
    expect(lowerRiskWindows([localHour(0, 6), localHour(0, 8)], 2)).toEqual([]);
  });

  it('breaks lower-risk windows on wind ≥ 15 km/h and on missing data', () => {
    expect(lowerRiskWindows([localHour(0, 6), localHour(0, 7, { wind: 15 }), localHour(0, 8), localHour(0, 9)], 2))
      .toEqual([{ start: 8, end: 10, maxScore: 17 }]);
    expect(lowerRiskWindows([localHour(0, 6), localHour(0, 7, { rh: null }), localHour(0, 8), localHour(0, 9)], 2))
      .toEqual([{ start: 8, end: 10, maxScore: 17 }]);
  });

  it.each([
    ['wind', { wind: null }, 2, 'wind'],
    ['relative humidity', { rh: null }, 2, 'relative humidity'],
    ['days since rain', {}, null, 'days since rain'],
  ])('hourlyRisk reports missing %s', (_label, values, dryDays, missing) => {
    const result = hourlyRisk(localHour(0, 8, values), dryDays);
    expect(result.score).toBeNull();
    expect(result.missing).toContain(missing);
    expect(result.level).toBe('Unknown');
  });
});

describe('Open-Meteo adapter', () => {
  it('maps hourly data to the mock engine contract and tags the real source', async () => {
    const fetchImpl = vi.fn().mockResolvedValue({ ok: true, json: async () => ({ hourly: {
      time: ['2026-12-12T06:00', '2026-12-12T07:00'], temperature_2m: [10, 11],
      relative_humidity_2m: [70, 68], wind_speed_10m: [4, 5], wind_gusts_10m: [7, 8], precipitation: [0, 0.2],
    } }) });
    const weather = await fetchHourly(community.lat, community.lon, fetchImpl);
    const url = new URL(fetchImpl.mock.calls[0][0]);
    expect(url.searchParams.get('latitude')).toBe(String(community.lat));
    expect(url.searchParams.get('timezone')).toBe('America/Lima');
    expect(weather.source).toContain('Open-Meteo');
    expect(weather.fetchedAt).toBeTruthy();
    expect(weather.hours[0]).toMatchObject({ temp: 10, rh: 70, wind: 4, gust: 7, precip: 0 });
    expect(weather.hours[0].time).toBe(new Date('2026-12-12T06:00:00-05:00').toISOString());
  });

  it('reports HTTP failures instead of fabricating weather', async () => {
    await expect(fetchHourly(community.lat, community.lon, async () => ({ ok: false, status: 503 }))).rejects.toThrow('503');
  });
});

describe('honest dry-day count', () => {
  it('returns the lookback limit with atLeast when no rain is found', () => {
    const hours = Array.from({ length: 14 * 24 }, (_, i) => ({ time: new Date(Date.UTC(2026, 11, 1) + i * 3600000).toISOString(), precip: 0 }));
    const ref = Date.UTC(2026, 11, 15);
    expect(daysSinceRain(hours, ref)).toEqual({ days: 14, atLeast: true });
  });
  it('counts days since the last rain ≥ 1 mm', () => {
    const hours = [{ time: new Date(Date.UTC(2026, 11, 10)).toISOString(), precip: 2 }, { time: new Date(Date.UTC(2026, 11, 11)).toISOString(), precip: 0.5 }];
    expect(daysSinceRain(hours, Date.UTC(2026, 11, 13, 1))).toEqual({ days: 3, atLeast: false });
  });
  it('uses the latest rain timestamp even if input hours are unordered', () => {
    const hours = [
      { time: new Date(Date.UTC(2026, 11, 11)).toISOString(), precip: 2 },
      { time: new Date(Date.UTC(2026, 11, 10)).toISOString(), precip: 3 },
    ];
    expect(daysSinceRain(hours, Date.UTC(2026, 11, 13, 1))).toEqual({ days: 2, atLeast: false });
  });
  it('shows "≥ N (lookback limit)" on the card instead of an invented number', () => {
    const weather = { source: 's', fetchedAt: '2026-12-12T12:00:00.000Z', hours: [localHour(-14, 6), localHour(0, 6), localHour(0, 7)] };
    const s = dailySummary(community, weather);
    expect(s.dryDaysAtLeast).toBe(true);
    expect(buildCard(s).variables[0].value).toMatch(/^≥ \d+ \(lookback limit\)$/);
  });
  it('requests 31 past days but gives v0.1 exactly the old 14-day lookback', async () => {
    // 31 past days + today + 2 forecast days = 34 local days of hourly data.
    const start = Date.parse('2026-11-12T00:00:00-05:00');
    const time = Array.from({ length: 34 * 24 }, (_, i) => new Date(start + i * 3600000 - 5 * 3600000).toISOString().slice(0, 16));
    const fill = (v) => time.map(() => v);
    const fetchImpl = vi.fn().mockResolvedValue({ ok: true, json: async () => ({ hourly: { time, temperature_2m: fill(15), relative_humidity_2m: fill(50), precipitation: fill(0), wind_speed_10m: fill(5), vapour_pressure_deficit: fill(1.1) } }) });
    const w = await fetchHourly(0, 0, fetchImpl);
    const url = new URL(fetchImpl.mock.calls[0][0]);
    expect(url.searchParams.get('past_days')).toBe('31');
    expect(url.searchParams.get('hourly')).toContain('vapour_pressure_deficit');
    expect(w.history).toHaveLength(34 * 24);
    expect(w.hours).toHaveLength(17 * 24); // 14 past days + today + 2 forecast days, as before
    expect(w.hours[0].time).toBe('2026-11-29T05:00:00.000Z'); // 00:00 Lima, 14 days before 13 Dec
    expect(w.hours[0].vpd).toBe(1.1);
  });
});

describe('cross-check and Bayes', () => {
  const decl = { id: 'd', lat: -13.32, lon: -71.95, date: '2026-12-11', start: 10, end: 12, type: 'Pasture renewal', communityName: 'Calca' };
  const at = (h, lat = -13.321, lon = -71.951) => ({ id: `h${h}${lat}`, lat, lon, time: new Date(limaTime("2026-12-11", h, 30)).toISOString() });
  it('declared only when near and inside the declared window', () => {
    const [inside, outside, far] = crossCheck([at(10), at(15), at(10, -13.5, -71.95)], [decl]);
    expect(inside).toMatchObject({ declared: true, level: 'community_report_received', priority: 'monitor' });
    expect(outside.declared).toBe(false);
    expect(far.declared).toBe(false);
    expect(outside.reasons.join(' ')).toMatch(/does not mean anyone did something wrong/);
  });
  it('reproduces the AGENTS.md examples', () => {
    expect(posterior(0.6)).toBeCloseTo(0.9, 2);
    expect(posterior(0.6, 0.9, 0.15)).toBeCloseTo(0.9, 2);
    expect(posterior(0.6, 0.1, 0.85)).toBeCloseTo(0.15, 2);
  });
  it('runCycle uses the given weather and reports the cross-check in the Verifier step', async () => {
    const weather = { source: 'Open-Meteo (forecast API)', fetchedAt: new Date().toISOString(), hours: [localHour(0, 6), localHour(0, 7)] };
    const run = createRunCycle(async () => weather);
    const checks = crossCheck([at(15)], [decl]);
    const steps = await run(community, { checks, sourceLabel: 'MOCK HOTSPOTS' });
    expect(steps[0].text).toContain('Open-Meteo');
    expect(steps.find((s) => s.agent === 'Verifier').text).toContain('1 satellite hotspot(s) within 15 km of Calca (MOCK HOTSPOTS): 0 match a community notice (DEMO), 1 undeclared');
  });
});
