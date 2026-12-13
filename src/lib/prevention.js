import { buildCard, quechuaFragments } from '../engine/messages.js';
import { limaHour } from '../engine/time.js';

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
    lowest: (w) => `In Peru, open burning of agricultural solid waste is prohibited, except for the exceptions set out in the regulations (DS 011-2026-MIDAGRI). The only behaviour with no risk of escape is not lighting a fire; if a burn happens anyway, these hours only indicate lower spread, never a permit or a recommendation: ${w}.`,
    noLowest: 'There are no lowest-spread hours: the only lower-risk choice is not to use fire.',
    advice: [
      'Avoid any fire use in the hours above, and warn neighbours who plan to use fire.',
      'If fire is used anyway: clear a firebreak and keep water and tools ready.',
      'Never leave a fire alone; put it out if the wind picks up, and tell the Willaq.',
    ],
    prohibited: 'In Peru, open burning of agricultural solid waste is prohibited, except for the exceptions set out in the regulations (DS 011-2026-MIDAGRI, Art. 28).',
    disclaimer: 'This is an experimental indicator: it does not guarantee safety. Follow local rules and authorities.',
  },
  es: {
    avoidAll: (s) => `Evite todo uso de fuego ${day(s, 'es')} (06:00–18:00)`,
    avoid: (s, r) => `Evite todo uso de fuego ${day(s, 'es')}: ${r}`,
    ifFire: 'Si en su comunidad se usa fuego de todos modos',
    lowest: (w) => `En el Perú, la quema al aire libre de residuos sólidos agrarios está prohibida, salvo las excepciones previstas en la normativa (DS 011-2026-MIDAGRI). La única conducta sin riesgo de escape es no encender fuego; si aun así ocurre una quema, estas horas solo indican menor propagación, nunca un permiso ni una recomendación: ${w}.`,
    noLowest: 'No hay horas de menor propagación: la única opción de menor riesgo es no usar fuego.',
    advice: [
      'Evite todo uso de fuego en las horas indicadas y avise a los vecinos que piensan usar fuego.',
      'Si se usa fuego de todos modos: haga una línea cortafuego y tenga agua y herramientas listas.',
      'Nunca deje el fuego solo; apáguelo si sube el viento y avise al Willaq.',
    ],
    prohibited: 'En el Perú, la quema al aire libre de residuos sólidos agrarios está prohibida, salvo las excepciones previstas en la normativa (DS 011-2026-MIDAGRI, Art. 28).',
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
    if (whyFacts(summary)) parts.push(whyLine(summary, lang));
    parts.push(
      es
        ? 'Si en su comunidad se usa fuego de todos modos: haga cortafuego, tenga agua, nunca deje el fuego solo y avise al Willaq. Esto no es un permiso.'
        : 'If your community uses fire anyway: clear a firebreak, keep water ready, never leave a fire alone and tell the Willaq. This is not a permit.',
    );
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
  return es
    ? `${head} EVITE usar fuego ${avoid}. Si se usa igual: cortafuego, agua, nunca solo, avise al Willaq. No es permiso. Experimental.`
    : `${head} AVOID fire use ${avoid}. If used anyway: firebreak, water, never alone, tell the Willaq. Not a permit. Experimental.`;
}

/** Voice-call fragments: the engine's fixed recording set (src/engine/messages.js FRAGMENT_CATALOG). */
export const voiceFragments = (summary) => quechuaFragments(summary);

/**
 * The plain-words "why" behind today's message: the hour of peak danger, the gust and the humidity then.
 * Same numbers everywhere (web, Telegram, SMS, voice). Returns null if the peak is unknown.
 */
/** "12–22" when the weather models disagree, otherwise the single best-estimate gust. */
export function gustTxt(f, dash = '–') {
  return f.gustLo != null && f.gustHi != null && f.gustHi > f.gustLo ? `${f.gustLo}${dash}${f.gustHi}` : String(f.gust);
}

/** Shown under a gust range: the weather models tend to underestimate gusts in this valley (docs/VALIDATION.md). */
export function gustCaveat(summary, lang = 'es') {
  const f = whyFacts(summary);
  if (!f || f.gust == null || f.gustLo == null || f.gustHi == null || !(f.gustHi > f.gustLo)) return null;
  return lang === 'es'
    ? 'Los modelos suelen subestimar las ráfagas del valle (2–16 km/h en nuestra comparación).'
    : 'The models tend to underestimate gusts in the valley (by 2–16 km/h in our comparison).';
}

export function whyFacts(summary) {
  const p = summary?.peak;
  if (!p || !Number.isFinite(p.hour)) return null;
  // The reason must explain the hours we ask people to avoid: take the most dangerous of those hours
  // (highest indicator score); if every hour is to be avoided, or none is listed, the day's peak.
  const avoid = new Set(avoidAllDay(summary) ? [] : avoidRanges(summary).flatMap((r) => Array.from({ length: r.end - r.start }, (_, i) => r.start + i)));
  const inAvoid = (summary.hours ?? []).filter((x) => avoid.has(limaHour(x.time)) && Number.isFinite(x.risk?.score));
  const best = inAvoid.reduce((m, x) => (!m || x.risk.score > m.risk.score ? x : m), null);
  const hour = best ? limaHour(best.time) : p.hour;
  const h = best ?? (summary.hours ?? []).find((x) => limaHour(x.time) === p.hour);
  const gust = Number.isFinite(h?.gust) ? h.gust : h?.wind ?? p.wind;
  const rh = Number.isFinite(h?.rh) ? h.rh : p.rh;
  const lo = Number.isFinite(h?.gustMin) ? Math.round(h.gustMin) : null;
  const hi = Number.isFinite(h?.gustMax) ? Math.round(h.gustMax) : null;
  return { hour, gust: Number.isFinite(gust) ? Math.round(gust) : null, gustLo: lo, gustHi: hi, rh: Number.isFinite(rh) ? Math.round(rh) : null };
}

export function whyLine(summary, lang = 'es') {
  const f = whyFacts(summary);
  if (!f) return lang === 'es' ? 'Por qué: sin datos suficientes de clima.' : 'Why: not enough weather data.';
  const parts = lang === 'es'
    ? [f.gust != null && `ráfagas de ${gustTxt(f, '–')} km/h`, f.rh != null && `humedad del aire de ${f.rh} %`]
    : [f.gust != null && `gusts of ${gustTxt(f, '–')} km/h`, f.rh != null && `air humidity of ${f.rh}%`];
  const what = parts.filter(Boolean).join(lang === 'es' ? ' y ' : ' and ');
  return lang === 'es'
    ? `Por qué: a las ${pad(f.hour)} habrá ${what}; con eso el fuego se escapa más fácil.`
    : `Why: at ${pad(f.hour)} there will be ${what}; that makes fire escape more easily.`;
}

const hh = (h) => String(h).padStart(2, '0');
const avoidWords = (summary) =>
  avoidAllDay(summary) ? null : avoidRanges(summary).map((r) => `${hh(r.start)} a ${hh(r.end)}`).join(' y ');

export const EXPLAIN_HOST = 'nina-willay-five.vercel.app';

/** Highest gust (km/h) during the hours to avoid: upper model value when there is a range. */
export function maxGust(summary) {
  const f = whyFacts(summary);
  if (!f) return null;
  return f.gustHi != null && f.gustHi > (f.gust ?? 0) ? f.gustHi : f.gust;
}

/**
 * The short, plain alert (field-test feedback: "too long, repetitive, technical words").
 * Same text for Telegram, /calca and the base of SMS and voice. Technical details live behind "📊 Detalles".
 */
export function plainAlert(summary, lang = 'es') {
  const es = lang !== 'en';
  const name = summary.community.name;
  const all = avoidAllDay(summary);
  const ranges = all ? [] : avoidRanges(summary).map((r) => (es ? `${hh(r.start)} a ${hh(r.end)} h` : `${hh(r.start)} to ${hh(r.end)}`));
  const when = all ? (es ? 'todo el día' : 'all day') : (es ? `de ${ranges.join(' y ')}` : `from ${ranges.join(' and ')}`);
  const g = maxGust(summary);
  const wind = g != null ? (es ? ` (hasta ${g} km/h)` : ` (up to ${g} km/h)`) : '';
  return es
    ? [
        `🔴 ${name}, hoy: EVITE EL FUEGO ${when}.`,
        `Por qué: en la tarde sube el viento${wind} y el pasto está seco — es el viento que ya siente al mediodía.`,
        'Qué hacer: no prenda fuego · tenga agua y cortafuego · avise a sus vecinos.',
        '¿Recibió? Toque ✅ · Esto no es un permiso para quemar.',
      ].join('\n')
    : [
        `🔴 ${name}, today: AVOID FIRE ${when}.`,
        `Why: in the afternoon the wind rises${wind} and the grass is dry — it is the wind you already feel at midday.`,
        'What to do: do not light fire · keep water and a firebreak · tell your neighbours.',
        'Received it? Tap ✅ · This is not a permit to burn.',
      ].join('\n');
}

/** Spanish SMS in the GSM-7 alphabet (no á í ó ú, so one 160-character segment). */
export function smsShort(summary) {
  const f = whyFacts(summary);
  const name = summary.community.name;
  const when = avoidWords(summary);
  const head = when ? `${name} hoy: EVITE EL FUEGO de ${when} h.` : `${name} hoy: EVITE EL FUEGO todo el dia.`;
  const g = f ? maxGust(summary) : null;
  const why = f ? ` Tarde: viento${g != null ? ` hasta ${g} km/h` : ''}, pasto seco.` : '';
  void gustTxt;
  const link = ` ${EXPLAIN_HOST}/explica?c=${summary.community.id}`;
  // One GSM-7 segment: drop the least important parts first, never the hours, the link or 'not a permit'.
  for (const text of [`${head}${why} Tenga agua, avise a vecinos. No es permiso para quemar.${link}`, `${head}${why} No es permiso para quemar.${link}`, `${head} No es permiso para quemar.${link}`]) {
    if (text.length <= 160) return text;
  }
  return `${head} No es permiso.${link}`.slice(0, 160);
}

export const WHY_AFTERNOON_ES = 'En la tarde el viento sube por la ladera y el pasto se seca; por eso el fuego se escapa más fácil.';

/** Spanish text for a voice call without a Quechua recording: hours to avoid, why, not a permit. */
export function voiceSpanish(summary) {
  const f = whyFacts(summary);
  const when = avoidWords(summary);
  const name = summary.community.name;
  return [
    `Aviso de Nina Willay para ${name}.`,
    when ? `Hoy evite el fuego de ${when} horas.` : 'Hoy evite el fuego todo el día.',
    f ? `Por qué: en la tarde sube el viento${maxGust(summary) != null ? `, hasta ${maxGust(summary)} kilómetros por hora,` : ''} y el pasto está seco. Es el viento que ya siente al mediodía.` : '',
    'Qué hacer: no prenda fuego, tenga agua y cortafuego, y avise a sus vecinos.',
    'Esto no es un permiso para quemar. Es un indicador experimental.',
  ].filter(Boolean).join(' ');
}
