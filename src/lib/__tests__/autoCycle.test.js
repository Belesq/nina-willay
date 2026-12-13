import { describe, expect, it } from 'vitest';
import { readAutoRun, saveAutoRun, shouldAutoRun } from '../autoCycle.js';
import { limaTime } from '../../engine/time.js';

const memory = () => {
  const m = new Map();
  return { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)) };
};

describe('automatic daily cycle', () => {
  it('runs on the first opening of a Cusco day, then not again that day', () => {
    const s = memory();
    const morning = limaTime('2026-12-12', 6, 10);
    expect(shouldAutoRun(readAutoRun(s), morning)).toBe(true);
    saveAutoRun('Calca', morning, s);
    expect(shouldAutoRun(readAutoRun(s), limaTime('2026-12-12', 23, 59))).toBe(false);
    expect(shouldAutoRun(readAutoRun(s), limaTime('2026-12-13', 0, 1))).toBe(true);
  });

  it('uses the Cusco day, not UTC: 20:00 and 23:30 in Cusco are the same day', () => {
    const s = memory();
    saveAutoRun('Pisac', limaTime('2026-12-12', 20, 0), s); // 01:00 UTC on the 13th
    expect(readAutoRun(s).date).toBe('2026-12-12');
    expect(shouldAutoRun(readAutoRun(s), limaTime('2026-12-12', 23, 30))).toBe(false);
  });
});
