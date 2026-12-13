// v0.3: L2-penalized logistic regression and its evaluation metrics, exactly as pre-registered in
// docs/VALIDATION.md ("v0.3 pre-registered method"). Pure functions, no dependencies.

export const sigmoid = (z) => (z >= 0 ? 1 / (1 + Math.exp(-z)) : Math.exp(z) / (1 + Math.exp(z)));

const meanOf = (xs) => xs.reduce((a, b) => a + b, 0) / xs.length;

/** Training mean and sample standard deviation for each column. */
export function standardizer(rows) {
  const k = rows[0].length;
  const mean = Array.from({ length: k }, (_, j) => meanOf(rows.map((r) => r[j])));
  const sd = mean.map((m, j) => Math.sqrt(rows.reduce((a, r) => a + (r[j] - m) ** 2, 0) / (rows.length - 1)) || 1);
  return { mean, sd };
}
export const standardize = (row, { mean, sd }) => row.map((v, j) => (v - mean[j]) / sd[j]);

/** Solve A x = b (small dense system) by Gaussian elimination with partial pivoting. */
export function solve(A, b) {
  const n = b.length;
  const M = A.map((r, i) => [...r, b[i]]);
  for (let c = 0; c < n; c++) {
    let p = c;
    for (let r = c + 1; r < n; r++) if (Math.abs(M[r][c]) > Math.abs(M[p][c])) p = r;
    [M[c], M[p]] = [M[p], M[c]];
    for (let r = c + 1; r < n; r++) {
      const f = M[r][c] / M[c][c];
      for (let k = c; k <= n; k++) M[r][k] -= f * M[c][k];
    }
  }
  const x = Array(n).fill(0);
  for (let r = n - 1; r >= 0; r--) x[r] = (M[r][n] - M[r].slice(r + 1, n).reduce((a, v, i) => a + v * x[r + 1 + i], 0)) / M[r][r];
  return x;
}

/**
 * Minimizes sum(log-loss) + (lambda/2)·Σw² (intercept not penalized) by Newton–Raphson.
 * X: standardized feature rows; y: 0/1. Returns { intercept, coef, iterations }.
 */
export function fitLogistic(X, y, lambda = 1, tol = 1e-8, maxIter = 100) {
  const k = X[0].length;
  let beta = Array(k + 1).fill(0);
  for (let it = 1; it <= maxIter; it++) {
    const g = Array(k + 1).fill(0);
    const H = Array.from({ length: k + 1 }, () => Array(k + 1).fill(0));
    X.forEach((row, i) => {
      const x = [1, ...row];
      const p = sigmoid(x.reduce((a, v, j) => a + v * beta[j], 0));
      const w = p * (1 - p);
      for (let a = 0; a <= k; a++) {
        g[a] += (p - y[i]) * x[a];
        for (let b = 0; b <= k; b++) H[a][b] += w * x[a] * x[b];
      }
    });
    for (let j = 1; j <= k; j++) { g[j] += lambda * beta[j]; H[j][j] += lambda; }
    const step = solve(H, g);
    beta = beta.map((v, j) => v - step[j]);
    if (Math.max(...step.map(Math.abs)) < tol) return { intercept: beta[0], coef: beta.slice(1), iterations: it };
  }
  return { intercept: beta[0], coef: beta.slice(1), iterations: maxIter };
}

export const predict = (model, z) => sigmoid(model.intercept + z.reduce((a, v, j) => a + v * model.coef[j], 0));

/** AUC = P(score of a positive > score of a negative), ties 0.5. */
export function auc(scores, y) {
  const pos = scores.filter((_, i) => y[i] === 1);
  const neg = scores.filter((_, i) => y[i] === 0);
  if (!pos.length || !neg.length) return null;
  let wins = 0;
  for (const p of pos) for (const n of neg) wins += p > n ? 1 : p === n ? 0.5 : 0;
  return wins / (pos.length * neg.length);
}

export const brier = (p, y) => meanOf(p.map((v, i) => (v - y[i]) ** 2));

/** Brier skill score against a constant climatological prediction. */
export const brierSkill = (p, y, baseRate) => 1 - brier(p, y) / brier(p.map(() => baseRate), y);

/** Reliability table over quintiles of the predicted probability. */
export function reliability(p, y, bins = 5) {
  const idx = p.map((v, i) => i).sort((a, b) => p[a] - p[b]);
  return Array.from({ length: bins }, (_, b) => {
    const part = idx.slice(Math.floor((b * idx.length) / bins), Math.floor(((b + 1) * idx.length) / bins));
    return {
      n: part.length,
      meanPredicted: part.length ? meanOf(part.map((i) => p[i])) : null,
      observed: part.length ? meanOf(part.map((i) => y[i])) : null,
    };
  });
}

/** Deterministic PRNG (mulberry32) for reproducible bootstrap. */
export function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Percentile bootstrap over groups (dates): each resample draws whole groups with replacement. */
export function bootstrapCI(groups, statistic, { reps = 2000, seed = 2026 } = {}) {
  const rand = rng(seed);
  const keys = [...groups.keys()];
  const values = [];
  for (let r = 0; r < reps; r++) {
    const p = [], y = [];
    for (let i = 0; i < keys.length; i++) {
      const g = groups.get(keys[Math.floor(rand() * keys.length)]);
      for (const row of g) { p.push(row.p); y.push(row.y); }
    }
    const v = statistic(p, y);
    if (v != null && Number.isFinite(v)) values.push(v);
  }
  values.sort((a, b) => a - b);
  const q = (f) => values[Math.min(values.length - 1, Math.max(0, Math.round(f * (values.length - 1))))];
  return [q(0.025), q(0.975)];
}
