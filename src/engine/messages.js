import audioManifest from '../data/audio_manifest.json' with { type: 'json' };
// Message builders (card, radio script, SMS, Quechua fragments). Pure functions of a dailySummary().
const DISCLAIMER = 'Experimental indicator. Does not guarantee safety. Follow local rules and authorities.';

/** "6" or "≥ 14 (lookback limit)" when no rain was found in the data we fetched. */
export function dryDaysText(summary, lang = 'en') {
  if (!summary.dryDaysAtLeast) return `${summary.dryDays}`;
  return lang === 'es' ? `≥ ${summary.dryDays} (límite de los datos consultados)` : `≥ ${summary.dryDays} (lookback limit)`;
}
const dryPhrase = (summary, lang) =>
  summary.dryDaysAtLeast
    ? lang === 'es' ? `al menos ${summary.dryDays} días sin lluvia` : `at least ${summary.dryDays} days without rain`
    : lang === 'es' ? `${summary.dryDays} días sin lluvia` : `${summary.dryDays} days without rain`;
const pad = (h) => `${String(h).padStart(2, '0')}:00`;
const windowText = (w) => `${pad(w.start)}–${pad(w.end)}`;

const DISCLAIMER_ES = 'Indicador experimental. No garantiza seguridad. Siga las normas y a las autoridades locales.';
export const LEVEL_ES = { Low: 'Bajo', Moderate: 'Moderado', High: 'Alto', 'Very high': 'Muy alto', Unknown: 'Sin datos' };
export const levelName = (level, lang = 'en') => (lang === 'es' ? LEVEL_ES[level] ?? level : level);

export function buildCard(summary, lang = 'en') {
  if (lang === 'es') return buildCardEs(summary);
  const { windows, postpone, peak } = summary;
  return {
    status: postpone ? `Postpone burning ${dayWord(summary, 'en')}` : 'Lower relative risk hours available',
    variables: [
      { label: 'Days since rain', value: dryDaysText(summary) },
      { label: 'Peak wind', value: peak ? `${peak.wind} km/h at ${pad(peak.hour)}` : 'n/a' },
      { label: 'Humidity at peak', value: peak?.rh != null ? `${peak.rh}%` : 'n/a' },
      { label: 'Peak indicator', value: peak ? `${peak.score}/100 (${peak.level})` : 'n/a' },
    ],
    why: postpone
      ? 'No block of 2+ hours between 06:00 and 17:00 has an indicator under 45 and wind under 15 km/h.'
      : `Between ${windows.map(windowText).join(' and ')} the indicator stays under 45 and wind under 15 km/h.` +
        (summary.afternoon.rises
          ? ` In the afternoon the indicator rises (average ${summary.afternoon.morningAvg} → ${summary.afternoon.afternoonAvg}${afternoonReasons(summary, 'en').replace(' (', '; ').replace(')', '')}).`
          : ''),
    uncertainty:
      (summary.isForecast ? 'This is a forecast for tomorrow and may change by then. ' : '') + 'Weights are unvalidated assumptions. Forecasts can change; local wind in valleys can differ from the grid forecast.' +
      (summary.missing.length ? ` Missing data: ${summary.missing.join('; ')}.` : ''),
    advice: [
      'Tell your neighbours and the community authority before burning.',
      'Clear a firebreak and keep water and tools ready.',
      'Never leave the burn alone; stop if the wind picks up.',
    ],
    source: summary.source,
    fetchedAt: summary.fetchedAt,
    disclaimer: DISCLAIMER,
  };
}

function buildCardEs(summary) {
  const { windows, postpone, peak } = summary;
  return {
    status: postpone ? `Posponga la quema ${dayWord(summary, 'es')}` : 'Hay horas de menor riesgo relativo',
    variables: [
      { label: 'Días sin lluvia', value: dryDaysText(summary, 'es') },
      { label: 'Viento máximo', value: peak ? `${peak.wind} km/h a las ${pad(peak.hour)}` : 'sin dato' },
      { label: 'Humedad en el pico', value: peak?.rh != null ? `${peak.rh}%` : 'sin dato' },
      { label: 'Indicador máximo', value: peak ? `${peak.score}/100 (${levelName(peak.level, 'es')})` : 'sin dato' },
    ],
    why: postpone
      ? 'Entre las 06:00 y las 17:00 no hay un bloque de 2 horas o más con el indicador debajo de 45 y viento menor de 15 km/h.'
      : `De ${windows.map(windowText).join(' y de ')} el indicador queda debajo de 45 y el viento debajo de 15 km/h.` +
        (summary.afternoon.rises
          ? ` En la tarde el indicador sube (promedio ${summary.afternoon.morningAvg} → ${summary.afternoon.afternoonAvg}${afternoonReasons(summary, 'es').replace(' (', '; ').replace(')', '')}).`
          : ''),
    uncertainty:
      (summary.isForecast ? 'Es un pronóstico para mañana y puede cambiar. ' : '') + 'Los pesos son supuestos sin validar. El pronóstico puede cambiar, y el viento en el valle puede ser distinto al del pronóstico.' +
      (summary.missing.length ? ` Datos que faltan: ${summary.missing.join('; ')}.` : ''),
    advice: [
      'Avise a sus vecinos y a la autoridad comunal antes de quemar.',
      'Haga una línea cortafuego y tenga agua y herramientas listas.',
      'Nunca deje la quema sola; pare si sube el viento.',
    ],
    source: summary.source,
    fetchedAt: summary.fetchedAt,
    disclaimer: DISCLAIMER_ES,
  };
}

const cap = (s) => s[0].toUpperCase() + s.slice(1);
function dayWord(summary, lang) {
  if (lang === 'es') return summary.dayOffset === 1 ? 'mañana' : 'hoy';
  return summary.dayOffset === 1 ? 'tomorrow' : 'today';
}

// Only mentions wind / humidity if the data shows that change.
function afternoonReasons(summary, lang) {
  const { windUp, rhDown } = summary.afternoon;
  if (lang === 'es') {
    if (windUp && rhDown) return ' (sube el viento y baja la humedad)';
    if (windUp) return ' (sube el viento)';
    if (rhDown) return ' (baja la humedad)';
    return '';
  }
  if (windUp && rhDown) return ' (wind rises and humidity drops)';
  if (windUp) return ' (wind rises)';
  if (rhDown) return ' (humidity drops)';
  return '';
}

// Data-driven description of why there is no window (only conditions that are present).
function postponeReasons(summary, lang) {
  const { maxWind, minRh } = summary.daylight;
  const parts = [];
  if (maxWind != null && maxWind >= 15) parts.push(lang === 'es' ? `viento de hasta ${Math.round(maxWind)} km/h` : `wind up to ${Math.round(maxWind)} km/h`);
  if (minRh != null && minRh < 35) parts.push(lang === 'es' ? `humedad de hasta ${minRh}%` : `humidity down to ${minRh}%`);
  if (summary.dryDays >= 7) parts.push(dryPhrase(summary, lang));
  return parts.join(lang === 'es' ? ', ' : ', ');
}

const DISCLAIMER_RADIO = {
  en: 'This is an experimental indicator: it does not guarantee safety. Follow local rules and authorities.',
  es: 'Este es un indicador experimental: no garantiza seguridad. Siga las normas y a las autoridades locales.',
};

export function buildRadioScript(summary, lang = 'en') {
  const name = summary.community.name;
  const w = summary.windows.map(windowText);
  const es = lang === 'es';
  const parts = [];
  parts.push(es ? `Atención, comunidad de ${name}.` : `Attention, ${name} community.`);
  if (summary.postpone) {
    const why = postponeReasons(summary, lang);
    parts.push(
      es
        ? `${cap(dayWord(summary, 'es'))} no hay horas de menor riesgo relativo para quemar${why ? `: ${why}` : ''}. Nina Willay recomienda posponer las quemas ${dayWord(summary, 'es')}.`
        : `${cap(dayWord(summary, 'en'))} there are no lower relative risk hours for burning${why ? `: ${why}` : ''}. Nina Willay recommends postponing burns ${dayWord(summary, 'en')}.`
    );
    parts.push(
      es
        ? 'Si ve fuego fuera de control, avise de inmediato a su autoridad comunal y a los bomberos.'
        : 'If you see a fire out of control, tell your community authority and firefighters right away.'
    );
  } else {
    parts.push(
      es
        ? `Para ${dayWord(summary, 'es')}, las horas de menor riesgo relativo para quemar son de ${w.join(' y ')}.`
        : `${cap(dayWord(summary, 'en'))} the lower relative risk hours for burning are ${w.join(' and ')}.`
    );
    if (summary.afternoon.rises) {
      parts.push(
        es
          ? `Por la tarde el indicador sube${afternoonReasons(summary, lang)}: evite quemar en la tarde.`
          : `In the afternoon the indicator rises${afternoonReasons(summary, lang)}: avoid burning in the afternoon.`
      );
    }
    parts.push(
      es
        ? 'Avise a sus vecinos, haga una línea cortafuego y tenga agua lista.'
        : 'Tell your neighbours, clear a firebreak and keep water ready.'
    );
  }
  parts.push(DISCLAIMER_RADIO[es ? 'es' : 'en']);
  return parts.join(' ');
}

export function buildSMS(summary, lang = 'en') {
  const name = summary.community.name;
  const es = lang === 'es';
  if (summary.postpone) {
    const why = postponeReasons(summary, lang);
    const whyText = why ? ` ${why[0].toUpperCase()}${why.slice(1)}.` : '';
    return es
      ? `NINA WILLAY ${name} ${summary.date}: POSPONGA la quema ${dayWord(summary, 'es')}.${whyText} Experimental, no garantiza seguridad.`
      : `NINA WILLAY ${name} ${summary.date}: POSTPONE burning ${dayWord(summary, 'en')}.${whyText} Experimental, not a safety guarantee.`;
  }
  const w = summary.windows.map(windowText).join(', ');
  return es
    ? `NINA WILLAY ${name} ${summary.date}: menor riesgo relativo ${w}.${summary.afternoon.rises ? ' No queme en la tarde.' : ''} Avise a vecinos, tenga agua. Experimental.`
    : `NINA WILLAY ${name} ${summary.date}: lower relative risk ${w}.${summary.afternoon.rises ? ' Avoid afternoon burning.' : ''} Warn neighbours, keep water. Experimental.`;
}

/**
 * The fixed set of short recordings a native speaker makes once (see public/audio/README.md and
 * docs/RECORDING_SCRIPT.md). Any day's voice message is assembled from these keys. Prevention framing:
 * hours to avoid fire first; never a permit. qu text stays empty until a native speaker provides it.
 */
const H = (h) => `${String(h).padStart(2, '0')}:00`;
export const FRAGMENT_CATALOG = [
  { key: 'greeting', es: 'Atención, comunidad.', en: 'Attention, community.' },
  { key: 'community_calca', es: 'Calca', en: 'Calca' },
  { key: 'community_pisac', es: 'Pisac', en: 'Pisac' },
  { key: 'community_urubamba', es: 'Urubamba', en: 'Urubamba' },
  { key: 'community_ollantaytambo', es: 'Ollantaytambo', en: 'Ollantaytambo' },
  { key: 'community_chinchero', es: 'Chinchero', en: 'Chinchero' },
  { key: 'day_today', es: 'Hoy.', en: 'Today.' },
  { key: 'day_tomorrow', es: 'Mañana.', en: 'Tomorrow.' },
  { key: 'alert_high', es: 'Hoy hay condiciones de mucho peligro de fuego. Escuche al Willaq.', en: 'Today there are conditions of high fire danger. Listen to the Willaq.' },
  { key: 'alert_low', es: 'Hoy el peligro de fuego es menor, pero tenga cuidado.', en: 'Today the fire danger is lower, but be careful.' },
  { key: 'why_afternoon', es: 'En la tarde el viento sube por la ladera y el pasto se seca; por eso el fuego se escapa más fácil.', en: 'In the afternoon the wind climbs the slope and the grass dries; that is why fire escapes more easily.' },
  { key: 'avoid_all', es: 'Hoy evite todo uso de fuego.', en: 'Today avoid any fire use.' },
  { key: 'avoid_from', es: 'Evite el fuego desde', en: 'Avoid fire from' },
  { key: 'to', es: 'hasta', en: 'to' },
  ...Array.from({ length: 13 }, (_, i) => ({ key: `hour_${String(6 + i).padStart(2, '0')}`, es: H(6 + i), en: H(6 + i) })),
  { key: 'if_fire', es: 'Si en su comunidad se usa fuego de todos modos:', en: 'If your community uses fire anyway:' },
  { key: 'precautions', es: 'Haga cortafuego, tenga agua, nunca deje el fuego solo, avise al Willaq.', en: 'Make a firebreak, keep water, never leave the fire alone, tell the Willaq.' },
  { key: 'not_permit', es: 'Esto no es un permiso para quemar.', en: 'This is not a permit to burn.' },
  { key: 'closing', es: 'Gracias. Cuidemos nuestra comunidad.', en: 'Thank you. Let us look after our community.' },
  { key: 'press_one', es: 'Marque 1 si escuchó este aviso.', en: 'Press 1 if you heard this alert.' },
  { key: 'reminder', es: 'Todavía no confirmó el aviso de hoy.', en: 'You have not confirmed today’s alert yet.' },
  { key: 'thanks_confirmed', es: 'Gracias, su confirmación quedó registrada.', en: 'Thank you, your confirmation was recorded.' },
  { key: 'relayed', es: 'Gracias por avisar a su comunidad.', en: 'Thank you for telling your community.' },
  { key: 'name_check', es: 'Pregunta para usted: ¿cómo diría «aviso de fuego» en su comunidad? ¿«Nina Willay» suena natural? Grabe su respuesta.', en: 'Question for you: how would you say “fire warning” in your community? Does “Nina Willay” sound natural? Record your answer.' },
];
const CATALOG = new Map(FRAGMENT_CATALOG.map((f) => [f.key, f]));
// Keys with a real native-speaker recording (written by scripts/import_audio.mjs). Others stay TEMP AUDIO.
export const RECORDED = new Set(audioManifest.keys ?? []);

/** Hours 06–18 outside the lowest-spread windows, as contiguous ranges (same rule as src/lib/prevention.js avoidRanges). */
function avoidSpans(summary) {
  const inWindow = (hr) => (summary.windows ?? []).some((w) => hr >= w.start && hr < w.end);
  const out = [];
  let cur = null;
  for (let hr = 6; hr < 18; hr++) {
    if (!inWindow(hr)) { if (cur) cur.end = hr + 1; else cur = { start: hr, end: hr + 1 }; } else if (cur) { out.push(cur); cur = null; }
  }
  if (cur) out.push(cur);
  return out;
}

export function quechuaFragments(summary) {
  const frag = (key) => ({ ...CATALOG.get(key), file: `/audio/${key}.mp3`, qu: null, temp: !RECORDED.has(key) });
  const tomorrow = summary.dayOffset === 1;
  const high = ['High', 'Very high'].includes(summary.peak?.level);
  const out = [
    frag('greeting'),
    ...(CATALOG.has(`community_${summary.community.id}`) ? [frag(`community_${summary.community.id}`)] : []),
    frag(tomorrow ? 'day_tomorrow' : 'day_today'),
    frag(high ? 'alert_high' : 'alert_low'),
  ];
  const avoid = avoidSpans(summary);
  if (summary.postpone || (avoid.length === 1 && avoid[0].start === 6 && avoid[0].end === 18)) {
    out.push(frag('avoid_all'));
  } else {
    for (const r of avoid) out.push(frag('avoid_from'), frag(`hour_${String(r.start).padStart(2, '0')}`), frag('to'), frag(`hour_${String(r.end).padStart(2, '0')}`));
  }
  out.push(frag('why_afternoon'), frag('if_fire'), frag('precautions'), frag('not_permit'), frag('closing'));
  return out;
}
