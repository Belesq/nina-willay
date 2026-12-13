import { buildCard } from '../engine/messages.js';

// Prevention framing for every message (card, radio, SMS, voice fragments, bot, A5 card).
// Order is always: hours to AVOID any fire use first; the lowest-spread hours only as secondary
// information "if fire is used anyway", never as authorization.
// It only imports src/engine (owned by another teammate) and never changes its numbers.

const pad = (h) => `${String(h).padStart(2, '0')}:00`;
export const span = (r) => `${pad(r.start)}–${pad(r.end)}`;
const DAY_START = 6;
const DAY_END = 18;

/** Daytime hours (06:00–18:00) outside every lowest-spread window, as ranges. */
export function avoidRanges(summary) {
  const inWindow = (hr) => summary.windows.some((w) => hr >= w.start && hr < w.end);
  const out = [];
  let cur = null;
  for (let hr = DAY_START; hr < DAY_END; hr++) {
    if (inWindow(hr)) continue;
    if (cur && cur.end === hr) cur.end = hr + 1;
    else {
      cur = { start: hr, end: hr + 1 };
      out.push(cur);
    }
  }
  return out;
}

/**
 * Intra-day contrast of the v0.1 indicator: afternoon peak (12:00–18:00) vs early-morning low (00:00–06:00).
 * Returns null when either part has no scored hour.
 */
export function intraDayContrast(summary, hourOf) {
  const scored = summary.hours.filter((h) => h.risk?.score != null).map((h) => ({ hour: hourOf(h.time), score: h.risk.score }));
  const pick = (from, to, better) => scored.filter((h) => h.hour >= from && h.hour < to).reduce((a, b) => (a && !better(b.score, a.score) ? a : b), null);
  const peak = pick(12, 18, (b, a) => b > a);
  const low = pick(0, 6, (b, a) => b < a);
  if (!peak || !low) return null;
  return { peak, low, diff: peak.score - low.score };
}

/** True when no lowest-spread window exists: avoid fire use all day. */
export const avoidAllDay = (summary) => summary.postpone || !summary.windows.length;

// A replayed past day is named by its date, never as "today".
const day = (summary, lang) =>
  summary.replay
    ? lang === 'es' ? `el ${summary.date}` : `on ${summary.date}`
    : lang === 'es' ? (summary.dayOffset === 1 ? 'mañana' : 'hoy') : summary.dayOffset === 1 ? 'tomorrow' : 'today';
export const dayLabel = day;
const cap = (s) => s[0].toUpperCase() + s.slice(1);
const list = (ranges, lang) => ranges.map(span).join(lang === 'es' ? ' y ' : ' and ');

// Only conditions present in the data (same thresholds the engine uses to explain a postponed day).
function reasons(summary, lang) {
  const es = lang === 'es';
  const { maxWind, minRh } = summary.daylight ?? {};
  const out = [];
  if (maxWind != null && maxWind >= 15) out.push(es ? `viento de hasta ${Math.round(maxWind)} km/h` : `wind up to ${Math.round(maxWind)} km/h`);
  if (minRh != null && minRh < 35) out.push(es ? `humedad de hasta ${minRh}%` : `humidity down to ${minRh}%`);
  if (summary.dryDays >= 7) {
    const n = summary.dryDays;
    out.push(es ? `${summary.dryDaysAtLeast ? 'al menos ' : ''}${n} días sin lluvia` : `${summary.dryDaysAtLeast ? 'at least ' : ''}${n} days without rain`);
  }
  return out.join(', ');
}

const T = {
  en: {
    avoidAll: (s) => `Avoid any fire use ${day(s, 'en')} (06:00–18:00)`,
    avoid: (s, r) => `Avoid any fire use ${day(s, 'en')}: ${r}`,
    ifFire: 'If fire is used anyway',
    lowest: (w) => `Lowest-spread hours (information, not authorization): ${w}.`,
    noLowest: 'There are no lowest-spread hours: the only lower-risk choice is not to use fire.',
    advice: [
      'Avoid any fire use in the hours above, and warn neighbours who plan to use fire.',
      'If fire is used anyway: clear a firebreak and keep water and tools ready.',
      'Never leave a fire alone; put it out if the wind picks up, and tell the Willaq.',
    ],
    prohibited: 'Burning agricultural waste is prohibited in Peru (DS 011-2026-MIDAGRI, Art. 28).',
    disclaimer: 'This is an experimental indicator: it does not guarantee safety. Follow local rules and authorities.',
  },
  es: {
    avoidAll: (s) => `Evite todo uso de fuego ${day(s, 'es')} (06:00–18:00)`,
    avoid: (s, r) => `Evite todo uso de fuego ${day(s, 'es')}: ${r}`,
    ifFire: 'Si en su comunidad se usa fuego de todos modos',
    lowest: (w) => `Horas de menor propagación (información, no autorización): ${w}.`,
    noLowest: 'No hay horas de menor propagación: la única opción de menor riesgo es no usar fuego.',
    advice: [
      'Evite todo uso de fuego en las horas indicadas y avise a los vecinos que piensan usar fuego.',
      'Si se usa fuego de todos modos: haga una línea cortafuego y tenga agua y herramientas listas.',
      'Nunca deje el fuego solo; apáguelo si sube el viento y avise al Willaq.',
    ],
    prohibited: 'Quemar residuos agrarios está prohibido en el Perú (DS 011-2026-MIDAGRI, Art. 28).',
    disclaimer: 'Este es un indicador experimental: no garantiza seguridad. Siga las normas y a las autoridades locales.',
  },
};
const tx = (lang) => T[lang === 'es' ? 'es' : 'en'];

/** Headline + secondary line, shared by the card, the A5 card and the bot. */
export function preventionLines(summary, lang = 'en') {
  const s = tx(lang);
  const all = avoidAllDay(summary);
  return {
    avoid: all ? s.avoidAll(summary) : s.avoid(summary, list(avoidRanges(summary), lang)),
    ifFire: s.ifFire,
    lowest: all ? s.noLowest : s.lowest(list(summary.windows, lang)),
    advice: s.advice,
    prohibited: s.prohibited,
  };
}

/** The engine's explanation card (same variables, why, uncertainty), with the prevention headline and advice. */
export function preventionCard(summary, lang = 'en') {
  const card = buildCard(summary, lang);
  const p = preventionLines(summary, lang);
  return { ...card, status: `${p.avoid}.`, ifFire: p.ifFire, lowest: p.lowest, advice: p.advice, prohibited: p.prohibited };
}

/** ~30-second community radio script. */
export function radioScript(summary, lang = 'en') {
  const es = lang === 'es';
  const s = tx(lang);
  const name = summary.community.name;
  const parts = [es ? `Atención, comunidad de ${name}.` : `Attention, ${name} community.`];
  if (avoidAllDay(summary)) {
    const why = reasons(summary, lang);
    parts.push(es ? `${cap(day(summary, 'es'))} evite todo uso de fuego${why ? `: ${why}` : ''}.` : `${cap(day(summary, 'en'))} avoid any fire use${why ? `: ${why}` : ''}.`);
    parts.push(es ? 'Si ve fuego fuera de control, avise de inmediato a su autoridad comunal y a los bomberos.' : 'If you see a fire out of control, tell your community authority and firefighters right away.');
  } else {
    const avoid = list(avoidRanges(summary), lang);
    parts.push(es ? `${cap(day(summary, 'es'))} evite todo uso de fuego de ${avoid.replace(/–/g, ' a ')}.` : `${cap(day(summary, 'en'))} avoid any fire use from ${avoid.replace(/–/g, ' to ')}.`);
    const w = list(summary.windows, lang);
    parts.push(
      es
        ? `Si en su comunidad se usa fuego de todos modos, las horas de menor propagación son de ${w.replace(/–/g, ' a ')}: es solo información, no es un permiso.`
        : `If your community uses fire anyway, the lowest-spread hours are ${w.replace(/–/g, ' to ')}: this is information only, not a permit.`,
    );
    parts.push(es ? 'Haga cortafuego, tenga agua, nunca deje el fuego solo y avise al Willaq.' : 'Clear a firebreak, keep water ready, never leave a fire alone and tell the Willaq.');
  }
  parts.push(s.disclaimer);
  return parts.join(' ');
}

/** Short SMS text. */
export function smsText(summary, lang = 'en') {
  const es = lang === 'es';
  const head = `NINA WILLAY ${summary.community.name} ${summary.date}:`;
  if (avoidAllDay(summary)) {
    return es
      ? `${head} EVITE todo uso de fuego ${day(summary, 'es')}. Experimental, no garantiza seguridad.`
      : `${head} AVOID any fire use ${day(summary, 'en')}. Experimental, not a safety guarantee.`;
  }
  const avoid = avoidRanges(summary).map(span).join(', ');
  const w = summary.windows.map(span).join(', ');
  return es
    ? `${head} EVITE usar fuego ${avoid}. Si se usa igual: menor propagación ${w} (no es permiso). Cortafuego, agua, avise al Willaq. Experimental.`
    : `${head} AVOID fire use ${avoid}. If used anyway: lowest spread ${w} (not a permit). Firebreak, water, tell the Willaq. Experimental.`;
}

/**
 * Voice-call fragments (same shape as the engine's quechuaFragments). TEMP: no native recording yet,
 * and the Quechua text stays empty until a native speaker provides it (no machine translation).
 */
export function voiceFragments(summary) {
  const frag = (key, es, en) => ({ key, file: `/audio/${key}.mp3`, qu: null, es, en, temp: true });
  const hourFrags = (r) => [
    frag('from', 'desde', 'from'),
    frag(`hour_${String(r.start).padStart(2, '0')}`, pad(r.start), pad(r.start)),
    frag('to', 'hasta', 'to'),
    frag(`hour_${String(r.end).padStart(2, '0')}`, pad(r.end), pad(r.end)),
  ];
  const tomorrow = summary.dayOffset === 1;
  const out = [
    frag('greeting', 'Atención, comunidad.', 'Attention, community.'),
    frag(`community_${summary.community.id}`, summary.community.name, summary.community.name),
    frag(tomorrow ? 'day_tomorrow' : 'day_today', tomorrow ? 'Mañana:' : 'Hoy:', tomorrow ? 'Tomorrow:' : 'Today:'),
  ];
  if (avoidAllDay(summary)) {
    out.push(frag('status_avoid_all', 'Evite todo uso de fuego todo el día.', 'Avoid any fire use all day.'));
  } else {
    out.push(frag('status_avoid', 'Evite todo uso de fuego:', 'Avoid any fire use:'));
    for (const r of avoidRanges(summary)) out.push(...hourFrags(r));
    out.push(frag('if_fire_anyway', 'Si se usa fuego de todos modos, horas de menor propagación, solo como información:', 'If fire is used anyway, lowest-spread hours, as information only:'));
    for (const w of summary.windows) out.push(...hourFrags(w));
    out.push(frag('advice', 'Haga cortafuego. Tenga agua lista. Nunca deje el fuego solo. Avise al Willaq.', 'Make a firebreak. Keep water ready. Never leave a fire alone. Tell the Willaq.'));
  }
  out.push(frag('disclaimer', 'Es un indicador experimental. No garantiza seguridad. Siga a sus autoridades.', 'This is an experimental indicator. It does not guarantee safety. Follow your authorities.'));
  return out;
}
