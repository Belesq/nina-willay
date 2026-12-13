// v0.3 features and prediction, shared by scripts/build_training_set.mjs, the web app and the Telegram report,
// so the model sees exactly the features it was trained on. Pre-registered in docs/VALIDATION.md.
import { ffwi } from './indices.js';
import { limaDateStr, limaHour } from './time.js';
import { predict, standardize } from './logistic.js';

const DAY = 86400000;
export const FEATURES = ['ffwi_pm', 'rh_min', 'gust_max', 'dry_days', 'vpd_pm'];
export const DRY_DAYS_CAP = 60;

/**
 * The five pre-registered features for one Lima date. hours: [{ time, temp, rh, wind, gust, precip, vpd }].
 * lookbackStartMs: start of the available weather history (dry_days falls back to it when no rain is found).
 * Returns null for a feature whose inputs are missing.
 */
export function featuresFor(hours, date, lookbackStartMs) {
  const rows = hours.map((h) => ({ ...h, ms: Date.parse(h.time) }));
  const day = rows.filter((h) => limaDateStr(h.ms) === date);
  const pm = day.filter((h) => limaHour(h.ms) >= 12 && limaHour(h.ms) < 17);
  const am = day.filter((h) => limaHour(h.ms) >= 6 && limaHour(h.ms) < 17);
  const max = (xs) => (xs.length && xs.every((x) => x != null) ? Math.max(...xs) : null);
  const min = (xs) => (xs.length && xs.every((x) => x != null) ? Math.min(...xs) : null);
  const noon = Date.parse(`${date}T12:00:00-05:00`);
  const rain = rows.filter((h) => h.ms <= noon && h.precip != null && h.precip >= 1);
  const since = rain.length ? Math.max(...rain.map((h) => h.ms)) : lookbackStartMs;
  return {
    ffwi_pm: max(pm.map((h) => (h.temp == null || h.rh == null || h.wind == null ? null : ffwi(h.temp, h.rh, h.wind)))),
    rh_min: min(am.map((h) => h.rh)),
    gust_max: max(am.map((h) => h.gust)),
    dry_days: Math.min(DRY_DAYS_CAP, Math.floor((noon - since) / DAY)),
    vpd_pm: max(pm.map((h) => h.vpd)),
  };
}

/** Probability (0–1) from the fitted model, or null if a feature is missing. */
export function predictV03(model, f) {
  if (!model || FEATURES.some((k) => f[k] == null || !Number.isFinite(f[k]))) return null;
  return predict({ intercept: model.intercept, coef: model.coef }, standardize(FEATURES.map((k) => f[k]), model));
}
