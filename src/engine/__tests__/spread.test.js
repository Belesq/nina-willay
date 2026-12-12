import { describe, expect, it } from 'vitest';
import { simulateSpread } from '../spread.js';

const downwindMass = grid => grid.reduce((total, row) => total + row.slice(21).reduce((sum, probability) => sum + probability, 0), 0);

describe('simulateSpread', () => {
  it('is reproducible for the same seed and returns the UI contract and parameters', () => {
    const input = { windKmh: 20, windDirDeg: 90, dryness: 0.65, steps: 5, runs: 30, seed: 42 };
    const first = simulateSpread(input);
    const second = simulateSpread(input);

    expect(first.grid).toEqual(second.grid);
    expect(first.grid).toHaveLength(41);
    expect(first.grid[0]).toHaveLength(41);
    expect(first.cellSizeM).toBe(50);
    expect(first.params).toMatchObject({ windKmh: 20, windDirDeg: 90, dryness: 0.65, steps: 5, runs: 30, seed: 42 });
    expect(first.note).toContain('not a validated fire model');
  });

  it('increases downwind spread at higher wind speeds', () => {
    const shared = { windDirDeg: 90, dryness: 0.65, steps: 10, runs: 200, seed: 31415 };
    const calmer = simulateSpread({ ...shared, windKmh: 4 }).grid;
    const windier = simulateSpread({ ...shared, windKmh: 35 }).grid;
    expect(downwindMass(windier)).toBeGreaterThan(downwindMass(calmer));
  });

  it('accepts the existing SpreadPanel input names and leaves unknown direction isotropic', () => {
    const result = simulateSpread({ wind: 12, windDir: null, rh: 30, dryDays: { days: 14, atLeast: true }, runs: 2, seed: 'ui' });
    expect(result.params).toMatchObject({ windKmh: 12, windDirDeg: null, runs: 2, seed: 'ui' });
    expect(result.params.dryness).toBeGreaterThan(0);
    expect(result.grid[20][20]).toBe(1);
  });
});
