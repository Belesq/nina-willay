// "Did we get yesterday right?" — pure functions, thresholds pre-registered in docs/VALIDATION.md (13 Dec 2026).
import { dailySummary } from '../engine/risk.js';
import { addDays, limaDateStr, limaHour, limaTime } from '../engine/time.js';
import { avoidAllDay, avoidRanges } from './prevention.js';

export const GUST_TOL_KMH = 10;
export const RH_TOL_PP = 10;
export const AVOID_MIN_JACCARD = 0.5;

/** The three numbers a message carries for day D (06:00–18:00 Lima). */
export function dayFacts(summary) {
  const day = (summary.hours ?? []).filter((h) => { const n = limaHour(h.time); return n >= 6 && n < 18; });
  const gusts = day.map((h) => h.gust).filter(Number.isFinite);
  const rhs = day.map((h) => h.rh).filter(Number.isFinite);
  if (!gusts.length || !rhs.length) return null;
  const allDay = avoidAllDay(summary);
  const avoid = allDay ? [] : avoidRanges(summary).flatMap((r) => Array.from({ length: r.end - r.start }, (_, i) => r.start + i));
  return { gust: Math.round(Math.max(...gusts)), rh: Math.round(Math.min(...rhs)), allDay, avoid };
}

const jaccard = (a, b) => {
  const A = new Set(a), B = new Set(b);
  const inter = [...A].filter((x) => B.has(x)).length;
  const union = new Set([...A, ...B]).size;
  return union ? inter / union : 1;
};

export function compareDay(fc, obs) {
  const gust = { fc: fc.gust, obs: obs.gust, hit: Math.abs(fc.gust - obs.gust) <= GUST_TOL_KMH };
  const rh = { fc: fc.rh, obs: obs.rh, hit: Math.abs(fc.rh - obs.rh) <= RH_TOL_PP };
  const allSame = fc.allDay && obs.allDay;
  const j = allSame ? 1 : fc.allDay || obs.allDay ? jaccard(fc.allDay ? range(6, 18) : fc.avoid, obs.allDay ? range(6, 18) : obs.avoid) : jaccard(fc.avoid, obs.avoid);
  const avoid = { fc: fc.allDay ? 'all' : spans(fc.avoid), obs: obs.allDay ? 'all' : spans(obs.avoid), jaccard: Math.round(j * 100) / 100, hit: j >= AVOID_MIN_JACCARD };
  return { gust, rh, avoid, hit: gust.hit && rh.hit && avoid.hit };
}
const range = (a, b) => Array.from({ length: b - a }, (_, i) => a + i);
/** [11,12,13,16] -> "11–14, 16–17" */
export function spans(hours) {
  const out = [];
  for (const h of [...hours].sort((a, b) => a - b)) {
    const last = out.at(-1);
    if (last && last[1] === h) last[1] = h + 1; else out.push([h, h + 1]);
  }
  return out.map(([a, b]) => `${String(a).padStart(2, '0')}–${String(b).padStart(2, '0')}`).join(', ') || '—';
}

/**
 * Builds the record for the last `days` days before `today`.
 * history: observed best-estimate hours (forecast API past_days); prev1: Previous Runs API previous_day1 hours;
 * stored: { 'YYYY-MM-DD': facts } from the 05:00 cron; firms: { 'YYYY-MM-DD': n detections ≤ 10 km }.
 */
export function verifyDays(community, { history, prev1 = [], stored = {}, firms = {} }, today, days = 30) {
  const out = [];
  for (let k = days; k >= 1; k--) {
    const d = addDays(today, -k);
    const obsHours = history.filter((h) => limaDateStr(h.time) <= d);
    if (!obsHours.some((h) => limaDateStr(h.time) === d)) continue;
    const obs = dayFacts(dailySummary(community, { hours: obsHours }, 0, limaTime(d, 23)));
    let fc = stored[d] ?? null;
    let how = 'stored';
    if (!fc) {
      const dayFc = prev1.filter((h) => limaDateStr(h.time) === d);
      if (!dayFc.length) continue;
      const before = history.filter((h) => limaDateStr(h.time) < d);
      fc = dayFacts(dailySummary(community, { hours: [...before, ...dayFc] }, 0, limaTime(d, 5)));
      how = 'reconstructed';
    }
    if (!fc || !obs) continue;
    out.push({ date: d, how, ...compareDay(fc, obs), firms: firms[d] ?? null });
  }
  return { days: out, hits: out.filter((x) => x.hit).length, total: out.length, yesterday: out.find((x) => x.date === addDays(today, -1)) ?? null };
}

const avoidTxt = (v, lang) => (v === 'all' ? (lang === 'es' ? 'todo el día' : 'all day') : v);
/** "¿Acertamos ayer? Anunciamos … ; pasó … ✔/✘. Récord: N de M días (fallos incluidos)." Same text on web and Telegram. */
export function yesterdayText(rec, lang = 'es') {
  const y = rec?.yesterday;
  if (!y) return null;
  const es = lang === 'es';
  const failed = ['gust', 'rh', 'avoid'].filter((k) => !y[k].hit).map((k) => (es ? { gust: 'ráfaga', rh: 'humedad', avoid: 'horas' } : { gust: 'gust', rh: 'humidity', avoid: 'hours' })[k]);
  const said = es
    ? `ráfagas de ${y.gust.fc} km/h, humedad mínima ${y.rh.fc} %, evitar fuego ${avoidTxt(y.avoid.fc, lang)}`
    : `gusts of ${y.gust.fc} km/h, minimum humidity ${y.rh.fc}%, avoid fire ${avoidTxt(y.avoid.fc, lang)}`;
  const was = es
    ? `${y.gust.obs} km/h, ${y.rh.obs} %, ${avoidTxt(y.avoid.obs, lang)}`
    : `${y.gust.obs} km/h, ${y.rh.obs}%, ${avoidTxt(y.avoid.obs, lang)}`;
  const mark = y.hit ? '✔' : `✘ (${es ? 'falló' : 'missed'}: ${failed.join(', ')})`;
  return es
    ? `¿Acertamos ayer? Anunciamos ${said}; pasó ${was} ${mark}. Récord: ${rec.hits} de ${rec.total} días (fallos incluidos).`
    : `Did we get yesterday right? We said ${said}; it was ${was} ${mark}. Record: ${rec.hits} of ${rec.total} days (misses included).`;
}
