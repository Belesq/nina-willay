import { hourlyRisk, lowerRiskWindows } from './risk.js';
import { limaHour } from './time.js';

export const COMMUNITY_ADJUSTMENT_LABEL = 'community-adjusted, experimental';
export const COMMUNITY_ADJUSTMENT_LABEL_ES = 'ajustado por la comunidad, experimental';

function copySummary(summary) {
  return {
    ...summary,
    hours: summary.hours.map(hour => ({
      ...hour,
      risk: hour.risk ? {
        ...hour.risk,
        components: { ...(hour.risk.components ?? {}) },
        reasons: [...(hour.risk.reasons ?? [])],
        missing: [...(hour.risk.missing ?? [])],
      } : hour.risk,
    })),
    windows: summary.windows?.map(window => ({ ...window })),
    peak: summary.peak ? { ...summary.peak } : summary.peak,
    afternoon: summary.afternoon ? { ...summary.afternoon } : summary.afternoon,
    daylight: summary.daylight ? { ...summary.daylight } : summary.daylight,
    missing: summary.missing ? [...summary.missing] : summary.missing,
  };
}

const average = values => values.length ? values.reduce((sum, value) => sum + value, 0) / values.length : null;
const hourOf = record => limaHour(record.time);

function recalculateAfternoon(hours) {
  const between = (start, end, field) => hours
    .filter(hour => hourOf(hour) >= start && hourOf(hour) < end)
    .map(field)
    .filter(value => value != null);
  const morning = average(between(6, 12, hour => hour.risk.score));
  const afternoon = average(between(12, 18, hour => hour.risk.score));
  const windMorning = average(between(6, 12, hour => hour.wind));
  const windAfternoon = average(between(12, 18, hour => hour.wind));
  const humidityMorning = average(between(6, 12, hour => hour.rh));
  const humidityAfternoon = average(between(12, 18, hour => hour.rh));
  return {
    morningAvg: morning == null ? null : Math.round(morning),
    afternoonAvg: afternoon == null ? null : Math.round(afternoon),
    rises: morning != null && afternoon != null && afternoon >= morning + 5,
    windUp: windMorning != null && windAfternoon != null && windAfternoon >= windMorning + 2,
    rhDown: humidityMorning != null && humidityAfternoon != null && humidityAfternoon <= humidityMorning - 5,
  };
}

function validateAnswer(value, name) {
  if (value != null && !['yes', 'no', 'unknown'].includes(value)) {
    throw new TypeError(`${name} must be yes, no, or unknown.`);
  }
}

/**
 * Apply community observations without changing the original summary.
 * Numeric dry-day input is used directly. The P2 panel's yes/no/unknown answers
 * are also accepted: strongerWind=yes adds an explicitly experimental +2 km/h;
 * dry vegetation, smoke direction, and recent rain/dew remain qualitative unless
 * a numeric observedDryDays value is supplied.
 */
export function applyCommunityObservations(summary, observations = {}, { lang = 'en' } = {}) {
  const es = lang === 'es';
  if (!summary || typeof summary !== 'object' || !Array.isArray(summary.hours)) {
    throw new TypeError('summary must be a daily summary with an hours array.');
  }
  if (!observations || typeof observations !== 'object' || Array.isArray(observations)) {
    throw new TypeError('observations must be an object.');
  }
  const { smokeDirection, observedDryDays, grassCrackles } = observations;
  const { dryVegetation, strongerWind, recentRain } = observations;
  if (observedDryDays != null && (!Number.isFinite(observedDryDays) || observedDryDays < 0)) {
    throw new RangeError('observedDryDays must be a non-negative number.');
  }
  if (grassCrackles != null && typeof grassCrackles !== 'boolean') {
    throw new TypeError('grassCrackles must be true, false, or omitted.');
  }
  validateAnswer(dryVegetation, 'dryVegetation');
  validateAnswer(strongerWind, 'strongerWind');
  validateAnswer(recentRain, 'recentRain');

  const original = copySummary(summary);
  const dryDays = observedDryDays ?? summary.dryDays;
  const dryDaysAtLeast = observedDryDays == null && Boolean(summary.dryDaysAtLeast);
  const windAdjustment = strongerWind === 'yes' ? 2 : 0;
  const effectiveGrassCrackles = grassCrackles ?? (dryVegetation === 'yes' ? true : dryVegetation === 'no' ? false : null);
  const hours = summary.hours.map(hour => {
    const adjusted = { ...hour, wind: hour.wind == null ? null : hour.wind + windAdjustment };
    return { ...adjusted, risk: hourlyRisk(adjusted, dryDays, dryDaysAtLeast) };
  });
  const windows = lowerRiskWindows(hours, dryDays);
  const scored = hours.filter(hour => hour.risk.score != null);
  const peakHour = scored.reduce((best, hour) => hour.risk.score > (best?.risk.score ?? -1) ? hour : best, null);
  const peak = peakHour ? {
    hour: hourOf(peakHour), score: peakHour.risk.score, level: peakHour.risk.level,
    wind: peakHour.wind, rh: peakHour.rh,
  } : null;
  const missing = hours.filter(hour => hour.risk.missing.length)
    .map(hour => `${String(hourOf(hour)).padStart(2, '0')}:00 — ${hour.risk.missing.join(', ')}`);
  const daylight = hours.filter(hour => hourOf(hour) >= 6 && hourOf(hour) < 17);
  const daylightWinds = daylight.map(hour => hour.wind).filter(value => value != null);
  const daylightHumidity = daylight.map(hour => hour.rh).filter(value => value != null);

  const smoke = smokeDirection != null ? String(smokeDirection).trim() : '';
  const explanations = [
    es
      ? `${COMMUNITY_ADJUSTMENT_LABEL_ES}: las observaciones de la comunidad son experimentales y el resumen original se conserva para comparar.`
      : `${COMMUNITY_ADJUSTMENT_LABEL}: community observations are experimental and preserve the original summary for comparison.`,
  ];
  if (observedDryDays != null) {
    explanations.push(es
      ? `Los ${observedDryDays} días sin lluvia reportados reemplazan los ${summary.dryDays} del pronóstico; se recalcularon el indicador por hora y las horas de menor riesgo.`
      : `The reported ${observedDryDays} dry days replace the forecast-based count of ${summary.dryDays}; hourly indicators and lower-risk windows were recalculated.`);
  }
  if (smoke) {
    explanations.push(es
      ? `Se reportó humo que va hacia: ${smoke}. Se muestra como contexto y no cambia el número, porque el pronóstico no tiene un ajuste local de dirección validado.`
      : `Smoke was reported moving ${smoke}. This is displayed as context and does not change the numeric score because the forecast has no validated local direction adjustment.`);
  }
  if (effectiveGrassCrackles != null) {
    explanations.push(effectiveGrassCrackles
      ? es
        ? 'Se reportó pasto seco que cruje. Esta señal de sequedad se registra, pero no suma puntos sin calibración local.'
        : 'Dry, crackling grass was reported. This qualitative dryness signal is recorded, but it does not add numeric points without local calibration.'
      : es
        ? 'No se reportó pasto que cruje; no se hizo ningún ajuste por esta señal.'
        : 'Dry, crackling grass was not reported; no numeric adjustment was made for this signal.');
  }
  if (strongerWind != null) {
    explanations.push(strongerWind === 'yes'
      ? es
        ? 'La comunidad reporta viento más fuerte en la ladera; la regla experimental suma 2 km/h al viento de cada hora y recalcula el indicador.'
        : 'The community reports stronger slope winds; the experimental rule adds 2 km/h to available hourly wind values and recalculates the indicator.'
      : strongerWind === 'no'
        ? es ? 'La comunidad no reportó viento más fuerte en la ladera; el viento del pronóstico no cambió.' : 'The community did not report stronger slope winds, so forecast wind values were left unchanged.'
        : es ? 'No se sabe si el viento en la ladera es más fuerte; el viento del pronóstico no cambió.' : 'Slope wind strength is unknown, so forecast wind values were left unchanged.');
  }
  if (recentRain != null) {
    explanations.push(recentRain === 'yes'
      ? es
        ? 'Se reportó lluvia reciente o rocío fuerte. Queda como contexto, porque no hay una cantidad ni una hora medida para recalcular los días sin lluvia.'
        : 'Recent rain or heavy dew was reported. It is kept as context because the answer does not provide a measured rainfall amount or time to recalculate dry days.'
      : recentRain === 'no'
        ? es ? 'No se reportó lluvia reciente ni rocío fuerte; los días sin lluvia no cambiaron.' : 'No recent rain or heavy dew was reported; the dry-day count was left unchanged.'
        : es ? 'No se sabe si hubo lluvia reciente o rocío fuerte; los días sin lluvia no cambiaron.' : 'Recent rain or heavy dew is unknown; the dry-day count was left unchanged.');
  }

  const adjustedSummary = {
    ...summary,
    dryDays,
    dryDaysAtLeast,
    hours,
    windows,
    postpone: windows.length === 0,
    peak,
    missing,
    afternoon: recalculateAfternoon(hours),
    daylight: {
      maxWind: daylightWinds.length ? Math.max(...daylightWinds) : null,
      minRh: daylightHumidity.length ? Math.min(...daylightHumidity) : null,
    },
    original,
    communityObservations: {
      smokeDirection: smokeDirection ?? null,
      observedDryDays: observedDryDays ?? null,
      grassCrackles: effectiveGrassCrackles,
      dryVegetation: dryVegetation ?? null,
      strongerWind: strongerWind ?? null,
      recentRain: recentRain ?? null,
    },
    communityAdjustmentLabel: COMMUNITY_ADJUSTMENT_LABEL,
  };
  const delta = peak && summary.peak ? peak.score - summary.peak.score : null;

  // `summary`, `delta`, and `explanation` are the existing P2 panel contract.
  return {
    summary: adjustedSummary,
    delta,
    explanation: explanations,
    label: COMMUNITY_ADJUSTMENT_LABEL,
    adjustedSummary,
    explanations,
  };
}
