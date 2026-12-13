// Same synthetic Lima data, viewed from different browser timezones, must give identical results.
// Node applies a change to process.env.TZ immediately, so one file can switch timezones between runs.
import { afterAll, describe, expect, it } from 'vitest';
import { dailySummary } from '../risk.js';
import { crossCheck } from '../verify.js';
import { applyCommunityObservations } from '../sensor.js';
import { buildCard, buildSMS } from '../messages.js';
import { a5Classification } from '../../lib/a5card.js';
import { addDays, fmtDateTime, limaDateStr, limaDay, limaHour, limaParts, limaTime } from '../time.js';

const ORIGINAL_TZ = process.env.TZ;
afterAll(() => { process.env.TZ = ORIGINAL_TZ; });

const community = { id: 'calca', name: 'Calca', lat: -13.3226, lon: -71.9567 };
const DAY = '2026-12-12';

// 3 Lima days of hourly data: calm mornings (06–11), windy dry afternoons (12–17), rain at 03:00 two days before.
function syntheticWeather() {
  const hours = [];
  for (let d = -2; d <= 1; d++) {
    for (let h = 0; h < 24; h++) {
      const afternoon = h >= 12 && h < 18;
      hours.push({
        time: new Date(limaTime(addDays(DAY, d), h)).toISOString(),
        temp: 12, rh: afternoon ? 25 : 70, wind: afternoon ? 22 : 6 + d, gust: 10, precip: d === -2 && h === 3 ? 4 : 0,
      });
    }
  }
  return { source: 'synthetic', fetchedAt: new Date(limaTime(DAY, 9)).toISOString(), hours };
}

// 23:30 Lima is already the next calendar day in London (04:30) and Kolkata (10:00): the hardest case.
const NOW = [limaTime(DAY, 23, 30), limaTime(DAY, 0, 30), limaTime(DAY, 12)];

function snapshot() {
  const weather = syntheticWeather();
  return NOW.map((now) => {
    const today = dailySummary(community, weather, 0, now);
    const tomorrow = dailySummary(community, weather, 1, now);
    const adjusted = applyCommunityObservations(today, { observedDryDays: 20 });
    const hotspot = { id: 'h1', lat: -13.3226, lon: -71.9567, time: new Date(limaTime(DAY, 9, 30)).toISOString() };
    const declaration = { id: 'd1', lat: -13.3227, lon: -71.9566, date: DAY, start: 8, end: 11, type: 'Pasture renewal' };
    return {
      date: today.date, tomorrowDate: tomorrow.date, hours: today.hours.length,
      windows: today.windows, tomorrowWindows: tomorrow.windows, peak: today.peak, dryDays: today.dryDays,
      adjustedWindows: adjusted.summary.windows, card: buildCard(today).status, sms: buildSMS(today),
      declared: crossCheck([hotspot], [declaration])[0].declared,
      a5: a5Classification(today).hours.join(','),
    };
  });
}

describe('Lima time helpers', () => {
  it('reads Lima wall time from an instant', () => {
    expect(limaParts('2026-12-13T04:30:00Z')).toMatchObject({ year: 2026, month: 12, day: 12, hour: 23, minute: 30 });
    expect(limaDateStr('2026-12-13T04:59:00Z')).toBe('2026-12-12');
    expect(limaDateStr('2026-12-13T05:00:00Z')).toBe('2026-12-13');
    expect(limaHour('2026-12-12T11:00:00Z')).toBe(6);
  });
  it('builds instants from Lima wall time and adds days across month/year ends', () => {
    expect(new Date(limaTime('2026-12-12', 6)).toISOString()).toBe('2026-12-12T11:00:00.000Z');
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
    expect(addDays('2026-03-01', -1)).toBe('2026-02-28');
    expect(limaDay(1, limaTime('2026-12-12', 23, 30))).toBe('2026-12-13');
  });
  it('formats in Lima time with a 24-hour clock', () => {
    expect(fmtDateTime('2026-12-12T23:04:00Z')).toBe('12 Dec 2026, 18:04');
  });
});

describe('same results in every browser timezone', () => {
  process.env.TZ = 'America/Lima';
  const lima = snapshot();

  it('produces sensible windows for the synthetic Lima day', () => {
    expect(lima[0].date).toBe('2026-12-12');
    expect(lima[0].tomorrowDate).toBe('2026-12-13');
    expect(lima[0].hours).toBe(24);
    expect(lima[0].windows.map((w) => [w.start, w.end])).toEqual([[6, 12]]);
    expect(lima[0].peak.hour).toBe(12);
    expect(lima[0].declared).toBe(true);
  });

  for (const tz of ['Europe/London', 'Asia/Kolkata', 'Pacific/Kiritimati', 'America/Los_Angeles', 'UTC']) {
    it(`matches Lima when the browser is in ${tz}`, () => {
      process.env.TZ = tz;
      // Sanity check that the timezone switch really took effect.
      if (tz !== 'UTC') expect(new Date(limaTime(DAY, 12)).getTimezoneOffset()).not.toBe(300);
      expect(snapshot()).toEqual(lima);
    });
  }
});
