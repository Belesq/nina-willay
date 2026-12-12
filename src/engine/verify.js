import { CONFIDENCE } from './confidence.js';
import { km } from './geo.js';

// Declaration window → [start, end] in ms. Dates/hours are local (Lima) wall time.
function windowOf(d) {
  const [y, m, day] = d.date.split('-').map(Number);
  return [new Date(y, m - 1, day, d.start).getTime(), new Date(y, m - 1, day, d.end).getTime()];
}

const pad = (h) => String(h).padStart(2, '0');

/**
 * crossCheck(hotspots, declarations, { radiusKm = 2 }) -> one result per hotspot:
 * { hotspot, declared, declaration, distanceKm, level, priority, reasons[], corroborations }
 * declared = a declaration within radiusKm whose time window contains the detection time.
 * A hotspot is never treated as a confirmed fire, and no result implies blame.
 */
export function crossCheck(hotspots = [], declarations = [], { radiusKm = 2 } = {}) {
  return hotspots.map((h) => {
    const t = new Date(h.time).getTime();
    const matches = declarations
      .map((d) => ({ d, dist: km(h, d), win: windowOf(d) }))
      .filter((x) => x.dist <= radiusKm && t >= x.win[0] && t <= x.win[1])
      .sort((a, b) => a.dist - b.dist);
    const others = hotspots.filter((o) => o !== h && km(h, o) <= 1 && Math.abs(new Date(o.time).getTime() - t) <= 3 * 3600000);
    const declared = matches.length > 0;
    const level = h.authorityConfirmed
      ? CONFIDENCE.CONFIRMED_BY_AUTHORITY
      : others.length
        ? CONFIDENCE.CORROBORATED_BY_SECOND_SOURCE
        : declared
          ? CONFIDENCE.COMMUNITY_REPORT_RECEIVED
          : CONFIDENCE.SATELLITE_UNVERIFIED;
    const reasons = [];
    if (declared) {
      const m = matches[0];
      reasons.push(`Matches a declared ${m.d.type.toLowerCase()} (${m.d.communityName}, ${pad(m.d.start)}:00–${pad(m.d.end)}:00) ${m.dist.toFixed(1)} km away.`);
    } else {
      reasons.push(`No declaration within ${radiusKm} km and inside its time window.`);
      reasons.push('This does not mean anyone did something wrong: many burns are not declared yet, and satellites also make false detections.');
    }
    if (others.length) reasons.push(`${others.length} other detection(s) within 1 km and 3 h.`);
    if (h.authorityConfirmed) reasons.push(h.note ?? 'Confirmed by an authority.');
    const priority = h.authorityConfirmed ? 'follow_official' : declared ? 'monitor' : others.length ? 'check_first' : 'check';
    return { hotspot: h, declared, declaration: matches[0]?.d ?? null, distanceKm: matches[0]?.dist ?? null, level, priority, reasons, corroborations: others.length };
  });
}
