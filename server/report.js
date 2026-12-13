import { fetchHourly } from '../src/engine/weather.js';
import { dailySummary } from '../src/engine/risk.js';
import { buildCard } from '../src/engine/messages.js';
import { COMMUNITIES } from '../src/data/communities.js';

// Same engine and same community coordinates as the web app, so the bot and the web show identical numbers.
export const COMMUNITY_IDS = COMMUNITIES.map((c) => c.id);
export const findCommunity = (id) => COMMUNITIES.find((c) => c.id === id) ?? null;
export { COMMUNITIES };

const pad = (h) => `${String(h).padStart(2, '0')}:00`;
const span = (r) => `${pad(r.start)}–${pad(r.end)}`;
const hhmm = (t) =>
  new Intl.DateTimeFormat('en-GB', { timeZone: 'America/Lima', hour: '2-digit', minute: '2-digit', hour12: false }).format(new Date(t));

/** Daytime hours (06:00–18:00) outside every lower-relative-risk window, as ranges. */
export function avoidRanges(summary) {
  const inWindow = (hr) => summary.windows.some((w) => hr >= w.start && hr < w.end);
  const out = [];
  let cur = null;
  for (let hr = 6; hr < 18; hr++) {
    if (inWindow(hr)) continue;
    if (cur && cur.end === hr) cur.end = hr + 1;
    else {
      cur = { start: hr, end: hr + 1 };
      out.push(cur);
    }
  }
  return out;
}

const T = {
  es: {
    avoid: (r) => `🔴 Evite todo uso de fuego: ${r}.`,
    avoidAll: '🔴 Hoy evite todo uso de fuego (06:00–18:00): no hay horas de menor riesgo relativo.',
    ifFire: 'Si en su comunidad se usa fuego de todos modos:',
    windows: (w) => `🟢 Horas de menor propagación: ${w}.`,
    noWindows: '🟢 Hoy no hay horas de menor propagación: lo mejor es posponer.',
    precautions: ['• Haga una línea cortafuego.', '• Tenga agua cerca.', '• Nunca deje el fuego solo.', '• Avise al Willaq antes de empezar.'],
    values: '📊 Valores del indicador:',
    source: (t) => `Datos: Open-Meteo, consultado a las ${t} (hora de Cusco).`,
    label: '⚠️ Indicador experimental — no es un permiso. Quemar residuos agrarios está prohibido (DS 011-2026-MIDAGRI).',
  },
  en: {
    avoid: (r) => `🔴 Avoid any fire use: ${r}.`,
    avoidAll: '🔴 Today avoid any fire use (06:00–18:00): there are no lower relative risk hours.',
    ifFire: 'If your community uses fire anyway:',
    windows: (w) => `🟢 Hours of lower spread: ${w}.`,
    noWindows: '🟢 There are no hours of lower spread today: postponing is best.',
    precautions: ['• Clear a firebreak.', '• Keep water close.', '• Never leave the fire alone.', '• Tell the Willaq before you start.'],
    values: '📊 Indicator values:',
    source: (t) => `Data: Open-Meteo, fetched at ${t} (Cusco time).`,
    label: '⚠️ Experimental indicator — not a permit. Burning agricultural waste is prohibited in Peru (DS 011-2026-MIDAGRI).',
  },
};

/** Plain-text report. Hours to avoid always come first. */
export function formatReport(summary, lang = 'es') {
  const s = T[lang === 'en' ? 'en' : 'es'];
  const card = buildCard(summary, lang === 'en' ? 'en' : 'es');
  const avoid = avoidRanges(summary);
  const lines = [`🔥 Nina Willay · ${summary.community.name} · ${summary.date}`, ''];
  lines.push(summary.postpone || avoid.length === 12 ? s.avoidAll : s.avoid(avoid.map(span).join(', ')));
  lines.push('', s.ifFire);
  lines.push(summary.postpone ? s.noWindows : s.windows(summary.windows.map(span).join(', ')));
  lines.push(...s.precautions, '', s.values);
  lines.push(...card.variables.map((v) => `• ${v.label}: ${v.value}`));
  lines.push('', s.source(hhmm(summary.fetchedAt)), '', s.label);
  return lines.join('\n');
}

/** Fetches live weather and builds today's summary for a community (same calls as the web app). */
export async function todaySummary(cid, { fetchImpl = fetch, now = Date.now() } = {}) {
  const c = findCommunity(cid);
  if (!c) throw new Error('unknown community');
  const weather = await fetchHourly(c.lat, c.lon, fetchImpl);
  return dailySummary(c, weather, 0, now);
}
