#!/usr/bin/env node
/**
 * v0.3: fits the pre-registered L2 logistic regression on 2023–2025 and evaluates it ONCE on 2026.
 * Reads data/training.csv (from scripts/build_training_set.mjs). Writes src/engine/model_v03.json,
 * the "v03" key of docs/backtest_results.json and prints the numbers for docs/VALIDATION.md.
 * Nothing here is tuned: features, lambda, bins and bootstrap are fixed in docs/VALIDATION.md.
 */
import { readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { auc, bootstrapCI, brier, brierSkill, fitLogistic, predict, reliability, standardize, standardizer } from '../src/engine/logistic.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const FEATURES = ['ffwi_pm', 'rh_min', 'gust_max', 'dry_days', 'vpd_pm'];
const LAMBDA = 1;
const r4 = (x) => (x == null ? null : Number(x.toFixed(4)));

const text = await readFile(path.join(ROOT, 'data', 'training.csv'), 'utf8');
const [header, ...lines] = text.trim().split(/\r?\n/);
const cols = header.split(',');
const all = lines.map((l) => Object.fromEntries(l.split(',').map((v, i) => [cols[i], v])));
const complete = all.filter((r) => FEATURES.every((f) => r[f] !== ''));
const rows = (split) => complete.filter((r) => r.split === split);
const train = rows('train');
const test = rows('test');
const Xraw = (rs) => rs.map((r) => FEATURES.map((f) => Number(r[f])));
const y = (rs) => rs.map((r) => Number(r.target));

const scaler = standardizer(Xraw(train));
const fit = fitLogistic(Xraw(train).map((x) => standardize(x, scaler)), y(train), LAMBDA);
const model = { intercept: fit.intercept, coef: fit.coef };
const baseRate = y(train).reduce((a, b) => a + b, 0) / train.length;
const byCommunity = Object.fromEntries([...new Set(train.map((r) => r.community))].map((c) => {
  const rs = train.filter((r) => r.community === c);
  return [c, r4(rs.filter((r) => r.target === '1').length / rs.length)];
}));

// ---- the single evaluation on 2026 ----
const pTest = Xraw(test).map((x) => predict(model, standardize(x, scaler)));
const yTest = y(test);
const groups = new Map();
test.forEach((r, i) => { if (!groups.has(r.date)) groups.set(r.date, []); groups.get(r.date).push({ p: pTest[i], y: yTest[i] }); });
const bss = (p, yy) => brierSkill(p, yy, baseRate);
const results = {
  trainCommunityDays: train.length,
  testCommunityDays: test.length,
  excludedMissingFeature: all.length - complete.length,
  trainBaseRate: r4(baseRate),
  testBaseRate: r4(yTest.reduce((a, b) => a + b, 0) / yTest.length),
  auc: r4(auc(pTest, yTest)), aucCI: bootstrapCI(groups, auc).map(r4),
  brier: r4(brier(pTest, yTest)), brierCI: bootstrapCI(groups, brier).map(r4),
  brierClimatology: r4(brier(pTest.map(() => baseRate), yTest)),
  brierSkill: r4(bss(pTest, yTest)), brierSkillCI: bootstrapCI(groups, bss).map(r4),
  reliability: reliability(pTest, yTest).map((b) => ({ n: b.n, meanPredicted: r4(b.meanPredicted), observed: r4(b.observed) })),
  meanPredictedTest: r4(pTest.reduce((a, b) => a + b, 0) / pTest.length),
};
const show = results.brierSkill > 0;

const out = {
  version: 'v0.3',
  note: 'Pre-registered in docs/VALIDATION.md. Target: at least one VIIRS detection within 10 km of the community point on that Lima day (mostly burning activity, not escaped fires). Experimental.',
  features: FEATURES, lambda: LAMBDA, mean: scaler.mean.map((v) => r4(v)), sd: scaler.sd.map((v) => r4(v)),
  intercept: r4(model.intercept), coef: model.coef.map(r4), iterations: fit.iterations,
  trainPeriod: '1 Aug – 12 Dec, 2023–2025', testPeriod: '1 Sep – 12 Dec 2026',
  trainBaseRate: r4(baseRate), trainBaseRateByCommunity: byCommunity,
  test: results,
  showInApp: show,
};
await writeFile(path.join(ROOT, 'src', 'engine', 'model_v03.json'), JSON.stringify(out, null, 2) + '\n');
const btFile = path.join(ROOT, 'docs', 'backtest_results.json');
const bt = JSON.parse(await readFile(btFile, 'utf8'));
bt.v03PreRegistered = out;
await writeFile(btFile, JSON.stringify(bt, null, 2) + '\n');
console.log(JSON.stringify(out, null, 1));
