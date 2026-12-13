import { describe, expect, it } from 'vitest';
import { auc, bootstrapCI, brier, brierSkill, fitLogistic, predict, reliability, rng, sigmoid, solve, standardize, standardizer } from '../logistic.js';

describe('logistic regression (v0.3)', () => {
  it('sigmoid is stable and symmetric', () => {
    expect(sigmoid(0)).toBe(0.5);
    expect(sigmoid(800)).toBe(1);
    expect(sigmoid(-800)).toBe(0);
    expect(sigmoid(2) + sigmoid(-2)).toBeCloseTo(1, 12);
  });
  it('solves a small linear system', () => {
    // 2x + y = 5, x + 3y = 10 → x = 1, y = 3
    const [x, y] = solve([[2, 1], [1, 3]], [5, 10]);
    expect(x).toBeCloseTo(1, 12);
    expect(y).toBeCloseTo(3, 12);
  });
  it('standardizes with the training mean and sample SD', () => {
    const s = standardizer([[1], [2], [3]]); // mean 2, sample SD 1
    expect(s.mean[0]).toBe(2);
    expect(s.sd[0]).toBeCloseTo(1, 12);
    expect(standardize([4], s)[0]).toBeCloseTo(2, 12);
  });
  it('with no features, the intercept is the log-odds of the base rate (hand check)', () => {
    // 1 positive of 4 → p = 0.25, logit = ln(1/3) = −1.0986
    const m = fitLogistic([[0], [0], [0], [0]], [1, 0, 0, 0], 1);
    expect(m.intercept).toBeCloseTo(Math.log(1 / 3), 8);
    expect(m.coef[0]).toBeCloseTo(0, 8);
  });
  it('the L2 penalty shrinks the coefficient, and the gradient is zero at the optimum', () => {
    const X = [[-1], [-1], [1], [1], [-1], [1]];
    const y = [0, 0, 1, 1, 1, 0];
    const free = fitLogistic(X, y, 1e-9);
    const pen = fitLogistic(X, y, 1);
    expect(Math.abs(pen.coef[0])).toBeLessThan(Math.abs(free.coef[0]));
    // ∂/∂w = Σ (p − y)·x + λ·w = 0
    const g = X.reduce((a, x, i) => a + (predict(pen, x) - y[i]) * x[0], 0) + 1 * pen.coef[0];
    expect(g).toBeCloseTo(0, 8);
    // Unpenalized: 2 of 3 positive at x = 1 → p = 2/3; 1 of 3 at x = −1 → p = 1/3
    expect(predict(free, [1])).toBeCloseTo(2 / 3, 6);
  });
  it('AUC, Brier and Brier skill match hand calculations', () => {
    expect(auc([0.9, 0.2, 0.6, 0.6], [1, 0, 1, 0])).toBeCloseTo(0.875, 12); // (1 + 1 + 1 + 0.5) / 4
    expect(brier([0.8, 0.2], [1, 0])).toBeCloseTo(0.04, 12);
    // climatology 0.5 → Brier 0.25; skill = 1 − 0.04/0.25 = 0.84
    expect(brierSkill([0.8, 0.2], [1, 0], 0.5)).toBeCloseTo(0.84, 12);
    expect(brierSkill([0.5, 0.5], [1, 0], 0.5)).toBe(0);
  });
  it('reliability uses quintiles of the predicted probability', () => {
    const p = [0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9, 1.0];
    const y = [0, 0, 0, 0, 0, 1, 1, 1, 1, 1];
    const r = reliability(p, y);
    expect(r.map((b) => b.n)).toEqual([2, 2, 2, 2, 2]);
    expect(r[0].meanPredicted).toBeCloseTo(0.15, 12);
    expect(r[4].observed).toBe(1);
  });
  it('bootstrap is reproducible with a fixed seed and resamples whole dates', () => {
    const groups = new Map([['d1', [{ p: 0.9, y: 1 }, { p: 0.1, y: 0 }]], ['d2', [{ p: 0.8, y: 1 }, { p: 0.3, y: 0 }]], ['d3', [{ p: 0.4, y: 1 }, { p: 0.6, y: 0 }]]]);
    const a = bootstrapCI(groups, auc, { reps: 200, seed: 2026 });
    const b = bootstrapCI(groups, auc, { reps: 200, seed: 2026 });
    expect(a).toEqual(b);
    expect(a[0]).toBeLessThanOrEqual(a[1]);
    const r = rng(1);
    expect(r()).not.toBe(r());
  });
});
