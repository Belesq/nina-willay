import { afterEach, describe, expect, it, vi } from 'vitest';
import { fetchHourly } from '../weather.js';
import { dailySummary, hourlyRisk, lowerRiskWindows } from '../risk.js';

const community = { id: 'calca', name: 'Calca', lat: -13.3226, lon: -71.9567, approx: true };
function localHour(dayOffset, hour, values = {}) {
  const date = new Date();
  date.setHours(0, 0, 0, 0);
  date.setDate(date.getDate() + dayOffset);
  date.setHours(hour);
  return { time: date.toISOString(), temp: 12, rh: 80, wind: 5, gust: 8, precip: 0, ...values };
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
