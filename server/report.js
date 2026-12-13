import { fetchHourly } from '../src/engine/weather.js';
import { dailySummary } from '../src/engine/risk.js';
import { buildCard } from '../src/engine/messages.js';
import { COMMUNITIES } from '../src/data/communities.js';
import { avoidRanges, gustCaveat, whyLine, plainAlert } from '../src/lib/prevention.js';
import { yesterdayText } from '../src/lib/yesterday.js';
import { stationText } from '../src/lib/station.js';
import { similarDay, similarText } from '../src/lib/similar.js';
import similarData from '../src/data/similar_days.json' with { type: 'json' };
import { computeIndicators } from '../src/engine/indices.js';
import { localNum } from '../src/lib/num.js';
import { fetchSlope } from '../src/engine/terrain.js';
import { pct, probabilityFor } from '../src/lib/probability.js';
import { RECORDED } from '../src/engine/messages.js';

export const PUBLIC_URL = (process.env.APP_URL || 'https://nina-willay-five.vercel.app').replace(/\/+$/, '');

/** The Quechua alert recording that matches today's level, or null if the native recording is not in the app yet. */
export function quechuaAlertAudio(summary, recorded = RECORDED, baseUrl = PUBLIC_URL) {
  const key = ['High', 'Very high'].includes(summary.peak?.level) ? 'alert_high' : 'alert_low';
  return recorded.has(key) ? { key, url: `${baseUrl}/audio/${key}.mp3` } : null;
}

/** Sends the matching Quechua audio after a text report. Missing recording: nothing happens. Never throws. */
export async function sendQuechuaAlert(tg, chatId, summary, recorded = RECORDED) {
  const a = quechuaAlertAudio(summary, recorded);
  if (!a) return false;
  try {
    await tg('sendAudio', { chat_id: Number(chatId), audio: a.url, caption: 'Aviso en quechua' });
    return true;
  } catch {
    return false;
  }
}

// Same engine and same community coordinates as the web app, so the bot and the web show identical numbers.
export const COMMUNITY_IDS = COMMUNITIES.map((c) => c.id);
export const findCommunity = (id) => COMMUNITIES.find((c) => c.id === id) ?? null;
export { COMMUNITIES };

const pad = (h) => `${String(h).padStart(2, '0')}:00`;
const span = (r) => `${pad(r.start)}–${pad(r.end)}`;
const hhmm = (t) =>
  new Intl.DateTimeFormat('en-GB', { timeZone: 'America/Lima', hour: '2-digit', minute: '2-digit', hour12: false }).format(new Date(t));

export { avoidRanges } from '../src/lib/prevention.js';

const T = {
  es: {
    avoid: (r) => `🔴 Evite todo uso de fuego: ${r}.`,
    avoidAll: '🔴 Hoy evite todo uso de fuego (06:00–18:00).',
    ifFire: 'Si en su comunidad se usa fuego de todos modos:',
    windows: (w) => `🟢 Horas de menor propagación (información, no autorización): ${w}.`,
    noWindows: '🟢 Hoy no hay horas de menor propagación: la única opción de menor riesgo es no usar fuego.',
    precautions: ['• Haga una línea cortafuego.', '• Tenga agua cerca.', '• Nunca deje el fuego solo.', '• Avise al Willaq antes de empezar.'],
    values: '📊 Valores del indicador:',
    source: (t) => `Datos: Open-Meteo, consultado a las ${t} (hora de Cusco).`,
    indices: '📐 Índices publicados (umbrales pre-registrados, no validados aquí):',
    agreement: (n) => `• ${n} de 4 índices publicados indican condiciones altas.`,
    pct: (name, p, d) => `• Pico de la tarde ${name}: más seco que el ${p}% de los últimos ${d} días aquí.`,
    hi: (h) => (h == null ? 'sin datos' : h ? 'alto' : 'no alto'),
    prob: (p, b, auc, brier) => `🛰️ Probabilidad estimada de detección satelital de fuego a ≤10 km hoy: ${p} % (promedio de temporada: ${b} %). Prueba 2026: AUC ${auc} (IC 95 % 0,73–0,85) para días con al menos una detección satelital VIIRS a ≤10 km — sobre todo actividad de quema, no incendios que se escapan; Brier ${brier}. Experimental.`,
    label: '⚠️ Indicador experimental — no es un permiso. En el Perú, la quema al aire libre de residuos sólidos agrarios está prohibida, salvo las excepciones previstas en la normativa (DS 011-2026-MIDAGRI).',
  },
  en: {
    avoid: (r) => `🔴 Avoid any fire use: ${r}.`,
    avoidAll: '🔴 Today avoid any fire use (06:00–18:00).',
    ifFire: 'If your community uses fire anyway:',
    windows: (w) => `🟢 Lowest-spread hours (information, not authorization): ${w}.`,
    noWindows: '🟢 There are no lowest-spread hours today: the only lower-risk choice is not to use fire.',
    precautions: ['• Clear a firebreak.', '• Keep water close.', '• Never leave the fire alone.', '• Tell the Willaq before you start.'],
    values: '📊 Indicator values:',
    source: (t) => `Data: Open-Meteo, fetched at ${t} (Cusco time).`,
    indices: '📐 Published indices (thresholds pre-registered, not validated here):',
    agreement: (n) => `• ${n} of 4 published indices indicate high conditions.`,
    pct: (name, p, d) => `• ${name} afternoon peak: drier than ${p}% of the last ${d} days here.`,
    hi: (h) => (h == null ? 'no data' : h ? 'high' : 'not high'),
    prob: (p, b, auc, brier) => `🛰️ Estimated probability of a satellite fire detection within 10 km today: ${p}% (season average: ${b}%). 2026 test: AUC ${auc} (95% CI 0.73–0.85) for days with at least one VIIRS satellite detection within 10 km — mostly burning activity, not escaped fires; Brier ${brier}. Experimental.`,
    label: '⚠️ Experimental indicator — not a permit. In Peru, open burning of agricultural solid waste is prohibited, except for the exceptions set out in the regulations (DS 011-2026-MIDAGRI).',
  },
};

/** Plain-text report. Hours to avoid always come first. */
/** Short plain alert + the experimental/legal label. Technical details: formatDetails (📊 Detalles, /detalles). */
export function formatReport(summary, lang = 'es') {
  const s = T[lang === 'en' ? 'en' : 'es'];
  const saved = summary.savedAt ? `\n💾 ${lang === 'en' ? `Data saved at ${hhmm(summary.savedAt)} (the public source is not answering now).` : `Datos guardados de ${hhmm(summary.savedAt)} (la fuente pública no responde ahora).`}` : '';
  return `${plainAlert(summary, lang === 'en' ? 'en' : 'es')}${saved}\n\n${s.label}`;
}

/** Everything technical (values, probability, AUC/Brier, indices, station, similar day, sources). Never deleted. */
export function formatDetails(summary, lang = 'es') {
  const s = T[lang === 'en' ? 'en' : 'es'];
  const card = buildCard(summary, lang === 'en' ? 'en' : 'es');
  const avoid = avoidRanges(summary);
  const lines = [`🔥 Nina Willay · ${summary.community.name} · ${summary.date}`, ''];
  lines.push(summary.postpone || avoid.length === 12 ? s.avoidAll : s.avoid(avoid.map(span).join(', ')));
  lines.push(`💬 ${whyLine(summary, lang === 'en' ? 'en' : 'es')}`);
  const gc = gustCaveat(summary, lang === 'en' ? 'en' : 'es');
  if (gc) lines.push(`   ${gc}`);
  lines.push('', s.ifFire);
  lines.push(...s.precautions, '', s.values);
  lines.push(...card.variables.map((v) => `• ${v.label}: ${v.value}`));
  const pr = summary.probability;
  if (pr) lines.push('', s.prob(pct(pr.p), pct(pr.base), localNum(pr.test.auc.toFixed(2), lang), localNum(pr.test.brier.toFixed(3), lang)));
  const yt = summary.yesterday && yesterdayText(summary.yesterday, lang === 'en' ? 'en' : 'es');
  if (yt) lines.push('', `🎯 ${yt}`);
  const sx = summary.station && stationText(summary.station, lang === 'en' ? 'en' : 'es');
  if (sx) lines.push(`🛫 ${sx}`);
  const st = similarText(summary.similar, lang === 'en' ? 'en' : 'es');
  if (st) lines.push('', `📜 ${st} ${lang === 'en' ? '(historical)' : '(histórico)'}`);
  const ind = summary.indicators;
  if (ind) {
    const v = (x) => (x == null ? '—' : x);
    lines.push('', s.indices, s.agreement(ind.agreement.high));
    if (ind.percentile?.v01.pct != null) lines.push(s.pct('v0.1', ind.percentile.v01.pct, ind.percentile.v01.days));
    if (ind.percentile?.ffwi.pct != null) lines.push(s.pct('Fosberg', ind.percentile.ffwi.pct, ind.percentile.ffwi.days));
    lines.push(
      `• Fosberg FFWI: ${v(ind.ffwi.value)} (${s.hi(ind.ffwi.high)})`,
      `• Ångström: ${v(ind.angstrom.value)} (${s.hi(ind.angstrom.high)})`,
      `• VPD: ${v(ind.vpd.value)} kPa (${s.hi(ind.vpd.high)})`,
      `• ${lang === 'en' ? 'Gust' : 'Ráfaga'}: ${v(ind.gust.value)} km/h, Beaufort ${v(ind.gust.beaufort)} (${s.hi(ind.gust.high)})`,
    );
  }
  lines.push('', s.source(hhmm(summary.fetchedAt)), '', s.label);
  return lines.join('\n');
}

/** Fetches live weather and builds today's summary for a community (same calls as the web app). */
export async function todaySummary(cid, { fetchImpl = fetch, now = Date.now(), store = null } = {}) {
  const c = findCommunity(cid);
  if (!c) throw new Error('unknown community');
  let weather;
  let savedAt = null;
  try {
    weather = await fetchHourly(c.lat, c.lon, fetchImpl);
    if (store?.saveWeather) await store.saveWeather(cid, weather).catch(() => {});
  } catch (e) {
    // Public source down: use the last good data (≤48 h) and say when it is from. Never invent data.
    const copy = store?.lastWeather ? await store.lastWeather(cid).catch(() => null) : null;
    if (!copy?.weather || now - copy.savedAt > 48 * 3600e3) throw e;
    weather = copy.weather;
    savedAt = copy.savedAt;
  }
  // Same indicator numbers as the web panel (src/engine/indices.js).
  const summary = dailySummary(c, weather, 0, now);
  const probability = probabilityFor(c, weather, summary.date);
  let yesterday = null;
  try {
    const { yesterdayRecord } = await import('./yesterday.js'); // dynamic: avoids an import cycle
    yesterday = await yesterdayRecord(cid, { fetchImpl, now: () => now });
  } catch { /* the record is optional; the alert never waits on it failing */ }
  let station = null;
  try {
    const { stationRecord } = await import('./station.js');
    station = (await stationRecord({ fetchImpl, now: () => now })).yesterday;
  } catch { /* optional context */ }
  let slopeDeg = null;
  try {
    slopeDeg = (await fetchSlope(c.lat, c.lon, fetchImpl)).slope;
  } catch { /* the explainer then uses its labelled default slope */ }
  return {
    ...summary,
    savedAt,
    slopeDeg,
    indicators: computeIndicators(c, weather, now),
    probability,
    yesterday,
    station,
    similar: probability ? similarDay(cid, probability.features, similarData, summary.date) : null,
  };
}
