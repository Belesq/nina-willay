import { describe, expect, it } from 'vitest';
import { hotspotsNear, insidePilot, nearestCommunity, roundPosition } from '../location.js';

const COMS = [
  { id: 'calca', name: 'Calca', lat: -13.3211, lon: -71.9556 },
  { id: 'pisac', name: 'Pisac', lat: -13.4206, lon: -71.8506 },
];

describe('use my location', () => {
  it('rounds to 2 decimals (~1 km) before use', () => {
    expect(roundPosition({ latitude: -13.326789, longitude: -71.951234 })).toEqual({ lat: -13.33, lon: -71.95 });
  });

  it('checks the pilot bounding box (W -72.40, S -13.60, E -71.70, N -13.10)', () => {
    expect(insidePilot({ lat: -13.33, lon: -71.95 })).toBe(true);
    expect(insidePilot({ lat: -13.6, lon: -72.4 })).toBe(true); // edge counts as inside
    expect(insidePilot({ lat: -12.05, lon: -77.04 })).toBe(false); // Lima
    expect(insidePilot({ lat: -13.52, lon: -71.97 })).toBe(true); // Cusco city is inside the box
    expect(insidePilot({ lat: -13.05, lon: -71.95 })).toBe(false); // just north
  });

  it('finds the nearest pilot community and hotspots within 10 km, nearest first', () => {
    const p = { lat: -13.33, lon: -71.95 };
    const n = nearestCommunity(p, COMS);
    expect(n.community.id).toBe('calca');
    expect(n.km).toBeLessThan(2);
    const hs = [
      { id: 'far', lat: -13.6, lon: -71.6 },
      { id: 'b', lat: -13.38, lon: -71.95 },
      { id: 'a', lat: -13.34, lon: -71.95 },
    ];
    expect(hotspotsNear(p, hs).map((x) => x.hotspot.id)).toEqual(['a', 'b']);
  });
});
