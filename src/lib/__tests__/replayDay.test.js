import { describe, expect, it } from 'vitest';
import { seasonReplayDay } from '../replayDay.js';
import { normalizeHotspot } from '../satellite.js';
import replay from '../../data/firms_replay.json';
import { COMMUNITIES } from '../../data/communities.js';

const calca = COMMUNITIES.find((c) => c.id === 'calca');
const at = (lat, lon, iso) => ({ lat, lon, time: iso });

describe('season replay day', () => {
  it('picks the Lima day with the most hotspots within 10 km, earliest on a tie', () => {
    const near = (iso) => at(calca.lat + 0.01, calca.lon, iso);
    const far = (iso) => at(calca.lat + 0.5, calca.lon, iso);
    const hs = [
      near('2026-09-10T15:00:00Z'), near('2026-09-10T18:00:00Z'),
      near('2026-09-12T15:00:00Z'), near('2026-09-12T16:00:00Z'),
      far('2026-09-20T15:00:00Z'), far('2026-09-20T15:00:00Z'), far('2026-09-20T15:00:00Z'),
      near('2026-11-02T15:00:00Z'), near('2026-11-02T15:00:00Z'), near('2026-11-02T15:00:00Z'), // outside Sep–Oct
      near('2026-09-15T03:00:00Z'), // 22:00 on 14 Sep in Lima
    ];
    const r = seasonReplayDay(hs, calca);
    expect(r.date).toBe('2026-09-10');
    expect(r.hotspots).toHaveLength(2);
    expect(r.hotspots[0].km).toBeLessThan(2);
  });

  it('finds a real day in the committed replay', () => {
    const r = seasonReplayDay(replay.hotspots.map(normalizeHotspot), calca);
    expect(r).not.toBeNull();
    expect(r.date >= '2026-09-01' && r.date <= '2026-10-31').toBe(true);
    expect(r.hotspots.length).toBeGreaterThan(0);
    for (const h of r.hotspots) expect(h.km).toBeLessThanOrEqual(10);
  });
});
