import { describe, expect, it } from 'vitest';
import { limaTime } from '../time.js';
import { applyCommunityObservations, COMMUNITY_ADJUSTMENT_LABEL } from '../sensor.js';

function summary() {
  return {
    community: { id: 'calca', name: 'Calca', lat: -13.32, lon: -71.95 },
    dryDays: 2,
    dryDaysAtLeast: false,
    windows: [],
    postpone: true,
    peak: { hour: 6, score: 19, level: 'Low', wind: 5, rh: 75 },
    afternoon: { morningAvg: 19, afternoonAvg: null, rises: false, windUp: false, rhDown: false },
    daylight: { maxWind: 5, minRh: 75 },
    missing: [],
    hours: [
      { time: new Date(limaTime("2026-12-12", 6)).toISOString(), wind: 5, rh: 75, risk: { score: 19, level: 'Low', components: {}, reasons: [], missing: [] } },
      { time: new Date(limaTime("2026-12-12", 7)).toISOString(), wind: 5, rh: 75, risk: { score: 19, level: 'Low', components: {}, reasons: [], missing: [] } },
    ],
  };
}

describe('applyCommunityObservations', () => {
  it('applies named observations, explains each one, and preserves original summary values', () => {
    const source = summary();
    const result = applyCommunityObservations(source, {
      smokeDirection: 'north-east', observedDryDays: 10, grassCrackles: true,
    });

    expect(result.label).toBe(COMMUNITY_ADJUSTMENT_LABEL);
    expect(result.summary.communityAdjustmentLabel).toBe('community-adjusted, experimental');
    expect(result.summary.original.dryDays).toBe(2);
    expect(result.summary.original.peak.score).toBe(19);
    expect(result.summary.dryDays).toBe(10);
    expect(result.summary.hours[0].risk.score).toBeGreaterThan(source.hours[0].risk.score);
    expect(result.explanation).toHaveLength(4);
    expect(result.explanation.join(' ')).toContain('north-east');
    expect(result.explanation.join(' ')).toContain('10 dry days');
    expect(result.explanation.join(' ')).toContain('crackling grass');
    expect(source.dryDays).toBe(2);
  });

  it('keeps the existing P2 panel result shape and handles yes/no/unknown answers', () => {
    const source = summary();
    const result = applyCommunityObservations(source, {
      dryVegetation: 'yes', strongerWind: 'yes', recentRain: 'unknown',
    });

    expect(result).toHaveProperty('summary.windows');
    expect(typeof result.delta).toBe('number');
    expect(Array.isArray(result.explanation)).toBe(true);
    expect(result.summary.original.hours[0].wind).toBe(5);
    expect(result.summary.hours[0].wind).toBe(7);
    expect(result.explanation.join(' ')).toContain('unknown');
  });
});
