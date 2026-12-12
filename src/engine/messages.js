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

export function buildCard(summary) {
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

export function buildSMS(summary) {
  const name = summary.community.name;
  if (summary.postpone) {
    const why = postponeReasons(summary, 'en');
    return `NINA WILLAY ${name} ${summary.date}: POSTPONE burning ${dayWord(summary, 'en')}.${why ? ` ${why[0].toUpperCase()}${why.slice(1)}.` : ''} Experimental, not a safety guarantee.`;
  }
  return `NINA WILLAY ${name} ${summary.date}: lower relative risk ${summary.windows.map(windowText).join(', ')}.${summary.afternoon.rises ? ' Avoid afternoon burning.' : ''} Warn neighbours, keep water. Experimental.`;
}

export function quechuaFragments(summary) {
  // Reusable fragments: each key is one short recording (see public/audio/README.md), so a
  // native speaker records a fixed set once and any day's message is assembled from it.
  // qu text stays empty until a native speaker provides it: no machine translation.
  const QU = null;
  const frag = (key, es, en) => ({ key, file: `/audio/${key}.mp3`, qu: QU, es, en, temp: true });
  const tomorrow = summary.dayOffset === 1;
  const out = [
    frag('greeting', 'Atención, comunidad.', 'Attention, community.'),
    frag(`community_${summary.community.id}`, summary.community.name, summary.community.name),
    frag(tomorrow ? 'day_tomorrow' : 'day_today', tomorrow ? 'Mañana:' : 'Hoy:', tomorrow ? 'Tomorrow:' : 'Today:'),
  ];
  if (summary.postpone) {
    out.push(frag('status_postpone', 'No queme. Posponga la quema.', 'Do not burn. Postpone burning.'));
  } else {
    out.push(frag('status_window', 'Horas de menor riesgo relativo:', 'Lower relative risk hours:'));
    for (const w of summary.windows) {
      out.push(frag('from', 'desde', 'from'));
      out.push(frag(`hour_${String(w.start).padStart(2, '0')}`, pad(w.start), pad(w.start)));
      out.push(frag('to', 'hasta', 'to'));
      out.push(frag(`hour_${String(w.end).padStart(2, '0')}`, pad(w.end), pad(w.end)));
    }
    if (summary.afternoon.rises) out.push(frag('afternoon_rises', 'En la tarde sube el riesgo. No queme en la tarde.', 'Risk rises in the afternoon. Do not burn in the afternoon.'));
    out.push(frag('advice', 'Avise a sus vecinos y al Willaq. Haga cortafuego. Tenga agua lista.', 'Tell your neighbours and the Willaq. Make a firebreak. Keep water ready.'));
  }
  out.push(frag('disclaimer', 'Es un indicador experimental. No garantiza seguridad. Siga a sus autoridades.', 'This is an experimental indicator. It does not guarantee safety. Follow your authorities.'));
  return out;
}
