import { describe, expect, it } from 'vitest';
import { distanceToAreaKm, nearProtected, NEAR_PROTECTED_KM } from '../protectedAreas.js';

// ~11 km square around (-13.2, -72.5)
const square = { name: 'Test', polys: [[[[-72.55, -13.25], [-72.45, -13.25], [-72.45, -13.15], [-72.55, -13.15], [-72.55, -13.25]]]] };

describe('protected area distance', () => {
  it('is 0 inside the polygon', () => {
    expect(distanceToAreaKm({ lat: -13.2, lon: -72.5 }, square)).toBe(0);
  });
  it('measures the distance to the nearest edge outside', () => {
    // 0.03° of longitude east of the edge at lat -13.2 ≈ 3.25 km
    expect(distanceToAreaKm({ lat: -13.2, lon: -72.42 }, square)).toBeCloseTo(3.25, 1);
  });
  it(`flags points within ${NEAR_PROTECTED_KM} km only`, () => {
    expect(nearProtected({ lat: -13.2, lon: -72.42 }, [square])?.area.name).toBe('Test');
    expect(nearProtected({ lat: -13.2, lon: -72.3 }, [square])).toBeNull();
  });
});
