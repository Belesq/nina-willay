// v0.2 published fire-weather indices, pre-registered in docs/VALIDATION.md ("v0.2 pre-registered method")
// before any value was computed. Thresholds are fixed there and must not be tuned. Sources: docs/SOURCES.md [S25–S28].
// v0.1 (risk.js) is frozen and unchanged; these are shown beside it.
import { dailySummary } from './risk.js';
import { limaDateStr, limaDay, limaHour, limaTime } from './time.js';

const KMH_PER_MPH = 1.609344;
const round = (x, d = 1) => (x == null || !Number.isFinite(x) ? null : Math.round(x * 10 ** d) / 10 ** d);

/** Fosberg (1978) equilibrium moisture content (%), from temperature (°F) and relative humidity (%). */
export function fosbergEmc(tempF, rh) {
  if (rh < 10) return 0.03229 + 0.281073 * rh - 0.000578 * rh * tempF;
  if (rh <= 50) return 2.22749 + 0.160107 * rh - 0.01478 * tempF;
  return 21.0606 + 0.005565 * rh ** 2 - 0.00035 * rh * tempF - 0.483199 * rh;
}

/** Fosberg Fire Weather Index (0–100) from °C, % and km/h. Null if an input is missing. */
export function ffwi(tempC, rh, windKmh) {
  if (tempC == null || rh == null || windKmh == null) return null;
  const m = Math.max(0, fosbergEmc(tempC * 1.8 + 32, rh));
  const x = Math.min(m, 30) / 30;
  const eta = Math.max(0, 1 - 2 * x + 1.5 * x ** 2 - 0.5 * x ** 3);
  const u = windKmh / KMH_PER_MPH;
  return Math.min(100, (eta * Math.sqrt(1 + u ** 2)) / 0.3002);
}

/** Ångström (1949) index: I = RH/20 + (27 − T)/10. Lower is more fire-prone. */
export const angstrom = (tempC, rh) => (tempC == null || rh == null ? null : rh / 20 + (27 - tempC) / 10);

/** Published Ångström classes. */
export function angstromClass(i) {
  if (i == null) return null;
  if (i > 4) return 'unlikely';
  if (i > 2.5) return 'unfavourable';
  if (i > 2) return 'favourable';
  return 'veryFavourable';
}

/** VPD bands (kPa) from Clarke et al. (2022) biome thresholds; see docs/VALIDATION.md. */
export const vpdBand = (kpa) => (kpa == null ? null : kpa >= 2.7 ? 'high' : kpa >= 1.3 ? 'elevated' : 'low');

/** WMO Beaufort number from a wind speed in km/h. */
export function beaufort(kmh) {
  if (kmh == null) return null;
  const upper = [1, 6, 12, 20, 29, 39, 50, 62, 75, 89, 103, 118];
  const b = upper.findIndex((u) => kmh < u);
  return b === -1 ? 12 : b;
}

export const THRESHOLDS = { ffwi: 50, angstrom: 2.5, vpd: 2.7, beaufort: 6 };

const inDay = (hours, date, from = 6, to = 17) => hours.filter((h) => limaDateStr(h.time) === date && limaHour(h.time) >= from && limaHour(h.time) < to);
const maxBy = (rows, f) => rows.reduce((best, h) => { const v = f(h); return v != null && (best == null || v > best.v) ? { v, h } : best; }, null);
const minOf = (rows, f) => { const v = rows.map(f).filter((x) => x != null); return v.length ? Math.min(...v) : null; };

/** Daily values (06:00–17:00 Lima) of the four published indices for one date, as pre-registered. */
export function dailyIndices(hours, date) {
  const day = inDay(hours, date);
  const f = maxBy(day, (h) => ffwi(h.temp, h.rh, h.wind));
  const maxT = maxBy(day, (h) => h.temp)?.v ?? null;
  const minRh = minOf(day, (h) => h.rh);
  const ang = angstrom(maxT, minRh);
  const vpd = maxBy(day, (h) => h.vpd);
  const gust = maxBy(day, (h) => h.gust);
  const out = {
    ffwi: { value: round(f?.v), hour: f ? limaHour(f.h.time) : null },
    angstrom: { value: round(ang, 2), cls: angstromClass(ang) },
    vpd: { value: round(vpd?.v, 2), band: vpdBand(vpd?.v), hour: vpd ? limaHour(vpd.h.time) : null },
    gust: { value: round(gust?.v), beaufort: beaufort(gust?.v), hour: gust ? limaHour(gust.h.time) : null },
  };
  out.ffwi.high = out.ffwi.value == null ? null : out.ffwi.value >= THRESHOLDS.ffwi;
  out.angstrom.high = out.angstrom.value == null ? null : out.angstrom.value <= THRESHOLDS.angstrom;
  out.vpd.high = out.vpd.value == null ? null : out.vpd.value >= THRESHOLDS.vpd;
  out.gust.high = out.gust.beaufort == null ? null : out.gust.beaufort >= THRESHOLDS.beaufort;
  const flags = [out.ffwi.high, out.angstrom.high, out.vpd.high, out.gust.high];
  out.agreement = { high: flags.filter(Boolean).length, of: 4, available: flags.filter((x) => x != null).length };
  return out;
}

/** Descriptive only (no published threshold): latest topsoil moisture and 7-day ET0 minus rain, up to `now`. */
export function waterBalance(hours, now) {
  const past = hours.filter((h) => Date.parse(h.time) <= now);
  const soil = [...past].reverse().find((h) => h.soil != null)?.soil ?? null;
  const week = past.filter((h) => Date.parse(h.time) > now - 7 * 86400000);
  const et0 = week.map((h) => h.et0).filter((v) => v != null);
  const rain = week.map((h) => h.precip).filter((v) => v != null);
  return {
    soil: round(soil, 3),
    et0MinusRain: et0.length >= 24 * 6 ? round(et0.reduce((a, b) => a + b, 0) - rain.reduce((a, b) => a + b, 0)) : null,
  };
}

const afternoonMax = (values) => (values.length ? Math.max(...values) : null);

/** Share of the previous `days` days whose value is strictly lower than today's (days without data are skipped). */
export function percentileOf(today, previous) {
  const prev = previous.filter((v) => v != null);
  if (today == null || !prev.length) return { pct: null, days: prev.length };
  return { pct: Math.round((100 * prev.filter((v) => v < today).length) / prev.length), days: prev.length };
}

/**
 * Everything the indicator panel and the Telegram report show for one community and day.
 * weather.history (31 days) is used when present; v0.1 numbers shown elsewhere are unchanged.
 * Percentiles compare the afternoon (12:00–17:00) maximum of v0.1 and of FFWI with the previous 30 days.
 */
export function computeIndicators(community, weather, now = Date.now(), { dayOffset = 0, percentileDays = 30 } = {}) {
  const hours = weather.history ?? weather.hours;
  const date = limaDay(dayOffset, now);
  const today = dailyIndices(hours, date);
  const v01Afternoon = (d, n) => {
    const s = dailySummary(community, { ...weather, hours }, d, n);
    return afternoonMax(s.hours.filter((h) => limaHour(h.time) >= 12 && limaHour(h.time) < 17 && h.risk.score != null).map((h) => h.risk.score));
  };
  const ffwiAfternoon = (d) => afternoonMax(inDay(hours, d, 12, 17).map((h) => ffwi(h.temp, h.rh, h.wind)).filter((v) => v != null));
  let percentile = null;
  if (weather.history && !weather.replay) {
    const prevDates = Array.from({ length: percentileDays }, (_, i) => limaDay(dayOffset - i - 1, now));
    const ref = (d) => limaTime(d, 23, 59);
    percentile = {
      v01: percentileOf(v01Afternoon(dayOffset, now), prevDates.map((d) => v01Afternoon(0, ref(d)))),
      ffwi: percentileOf(ffwiAfternoon(date), prevDates.map(ffwiAfternoon)),
    };
  }
  return { date, ...today, water: waterBalance(hours, Math.min(now, limaTime(date, 23, 59))), percentile };
}
