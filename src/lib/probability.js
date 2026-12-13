// v0.3 probability for one community and Lima date, shared by the web app and the Telegram report.
import model from '../engine/model_v03.json' with { type: 'json' };
import { featuresFor, predictV03 } from '../engine/v03.js';

export const MODEL_V03 = model;

/** { p, base, features, test } or null when the model is not shown (pre-registered rule) or a feature is missing. */
export function probabilityFor(community, weather, date) {
  if (!model.showInApp || !weather) return null;
  const hours = weather.history ?? weather.hours ?? [];
  if (!hours.length) return null;
  const lookbackStart = Math.min(...hours.map((h) => Date.parse(h.time)));
  const features = featuresFor(hours, date, lookbackStart);
  const p = predictV03(model, features);
  if (p == null) return null;
  return {
    p,
    base: model.trainBaseRateByCommunity[community.id] ?? model.trainBaseRate,
    features,
    test: { auc: model.test.auc, brier: model.test.brier, skill: model.test.brierSkill },
  };
}

export const pct = (x) => (x < 0.01 ? '< 1' : String(Math.round(x * 100)));
