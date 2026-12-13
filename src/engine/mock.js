// DEMO ENGINE (mock): FAKE weather only, labeled DEMO DATA. Not used in the live app
// (index.js exports real.js). Kept for offline demos and UI work without network:
// switch index.js to `export * from './mock.js'`. All other logic is the real engine's.
import { dailySummary as realDailySummary } from './risk.js';
import { createRunCycle } from './agents.js';
import { addDays, limaDay, limaTime } from './time.js';

export { daysSinceRain, riskLevel, hourlyRisk, lowerRiskWindows } from './risk.js';
export { buildCard, buildRadioScript, buildSMS, quechuaFragments, dryDaysText, levelName } from './messages.js';
export { posterior, explainSteps } from './bayes.js';
export { CONFIDENCE, CONFIDENCE_LEVELS } from './confidence.js';
export { crossCheck } from './verify.js';
export { COMMUNITIES } from './real.js';

export const IS_MOCK = true;
// Small deterministic PRNG so the same community gives the same demo data.
function seeded(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function hashCoords(lat, lon) {
  return Math.abs(Math.round(lat * 1000) * 31 + Math.round(lon * 1000) * 17);
}

const round1 = (n) => Math.round(n * 10) / 10;

export async function fetchHourly(lat, lon) {
  await new Promise((r) => setTimeout(r, 350));
  const rand = seeded(hashCoords(lat, lon));
  const windiness = 0.8 + rand() * 0.5;
  const today = limaDay(0); // Lima calendar day, whatever the viewer's timezone
  const hours = [];
  // Like Open-Meteo with past_days=7: 7 past days + today + forecast until now + 48 h, hourly.
  const end = Date.now() + 48 * 3600000;
  for (let d = -7; d <= 2; d++) {
    for (let h = 0; h < 24; h++) {
      const t = new Date(limaTime(addDays(today, d), h));
      if (t.getTime() > end) break;
      const day = Math.sin(((h - 9) / 24) * 2 * Math.PI); // peaks ~15:00
      // Demo variety: the forecast for the coming days is windier.
      const trend = d >= 1 ? 1.2 : 1;
      const base = d >= 1 && windiness > 1 ? 20 : 12; // a windy front in some communities
      const wind = Math.max(2, (base + 11 * day) * windiness * trend + (rand() - 0.5) * 4);
      const hour = {
        time: t.toISOString(),
        temp: round1(10 + 9 * day + (rand() - 0.5) * 2),
        rh: Math.round(Math.min(95, Math.max(15, 55 - 30 * day + (rand() - 0.5) * 8))),
        wind: round1(wind),
        gust: round1(wind * 1.6),
        precip: d === -7 && h === 18 ? 2.4 : 0,
      };
      // One deliberately missing value so the UI shows the missing-data list.
      if (d === 0 && h === 14) hour.rh = null;
      hours.push(hour);
    }
  }
  return { source: 'DEMO DATA (mock engine, not Open-Meteo)', fetchedAt: new Date().toISOString(), hours };
}

export function dailySummary(community, weather, dayOffset = 0) {
  return { ...realDailySummary(community, weather, dayOffset), isDemo: true };
}

export const runCycle = createRunCycle(fetchHourly);