import { limaDateStr } from '../engine/time.js';
import { distanceKm } from './geo.js';

// "Real fire season" mode: the real day in Sep–Oct 2026 with the most NASA FIRMS hotspots near a community.
export const SEASON = { from: '2026-09-01', to: '2026-10-31', km: 10 };

/**
 * hotspots: normalized replay hotspots ({ lat, lon, time, ... }). Returns
 * { date, hotspots: [{ ...h, km }] } for the Lima calendar day with the most hotspots within `km`
 * of the community (earliest day on a tie), or null if there are none.
 */
export function seasonReplayDay(hotspots, community, { from, to, km } = SEASON) {
  const byDay = new Map();
  for (const h of hotspots ?? []) {
    const date = limaDateStr(h.time);
    if (date < from || date > to) continue;
    const d = distanceKm(community, h);
    if (d > km) continue;
    if (!byDay.has(date)) byDay.set(date, []);
    byDay.get(date).push({ ...h, km: Math.round(d * 10) / 10 });
  }
  let best = null;
  for (const [date, list] of [...byDay].sort(([a], [b]) => (a < b ? -1 : 1))) {
    if (!best || list.length > best.hotspots.length) best = { date, hotspots: list };
  }
  if (best) best.hotspots.sort((a, b) => (a.time < b.time ? -1 : 1));
  return best;
}
