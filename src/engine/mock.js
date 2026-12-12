// DEMO ENGINE (mock) — used by the UI until the real engine (branch `engine`) is merged.
// Same function names as the file contracts in AGENTS.md. All weather here is FAKE and
// labeled DEMO DATA. The risk formula is the agreed EXPERIMENTAL heuristic so the UI
// behaves like the real thing, but every number this file produces is demo data.

export const IS_MOCK = true;

// TEMP: until src/data/communities.js (Person 3) lands. Approximate district-capital
// coordinates, labeled as approximate.
export const COMMUNITIES = [
  { id: 'calca', name: 'Calca', lat: -13.3226, lon: -71.9567, approx: true },
  { id: 'pisac', name: 'Pisac', lat: -13.4236, lon: -71.8506, approx: true },
  { id: 'urubamba', name: 'Urubamba', lat: -13.3047, lon: -72.1158, approx: true },
  { id: 'ollantaytambo', name: 'Ollantaytambo', lat: -13.2583, lon: -72.2633, approx: true },
  { id: 'chinchero', name: 'Chinchero', lat: -13.3925, lon: -72.0486, approx: true },
];

const DISCLAIMER =
  'Experimental indicator. Does not guarantee safety. Follow local rules and authorities.';

// Small deterministic PRNG so the same community gives the same demo data.
function seeded(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function hashCoords(lat, lon) {
  return Math.abs(Math.round(lat * 1000) * 31 + Math.round(lon * 1000) * 17);
}

const round1 = (n) => Math.round(n * 10) / 10;

// --- weather.js -----------------------------------------------------------
export async function fetchHourly(lat, lon) {
  await new Promise((r) => setTimeout(r, 350));
  const rand = seeded(hashCoords(lat, lon));
  const windiness = 0.8 + rand() * 0.5;
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const hours = [];
  // Like Open-Meteo with past_days=7: 7 past days + today + forecast until now + 48 h, hourly.
  const end = Date.now() + 48 * 3600000;
  for (let d = -7; d <= 2; d++) {
    for (let h = 0; h < 24; h++) {
      const t = new Date(today);
      t.setDate(t.getDate() + d);
      t.setHours(h);
      if (t.getTime() > end) break;
      const day = Math.sin(((h - 9) / 24) * 2 * Math.PI); // peaks ~15:00
      // Demo variety: the forecast for the coming days is windier.
      const trend = d >= 1 ? 1.2 : 1;
      const base = d >= 1 && windiness > 1 ? 20 : 12; // a windy front in some communities
      const wind = Math.max(2, (base + 11 * day) * windiness * trend + (rand() - 0.5) * 4);
      const hour = {
        time: t.toISOString(),
        temp: round1(10 + 9 * day + (rand() - 0.5) * 2),
        rh: Math.round(Math.min(95, Math.max(15, 55 - 30 * day + (rand() - 0.5) * 8))),
        wind: round1(wind),
        gust: round1(wind * 1.6),
        precip: d === -7 && h === 18 ? 2.4 : 0,
      };
      // One deliberately missing value so the UI shows the missing-data list.
      if (d === 0 && h === 14) hour.rh = null;
      hours.push(hour);
    }
  }
  return { source: 'DEMO DATA (mock engine, not Open-Meteo)', fetchedAt: new Date().toISOString(), hours };
}

// --- risk.js --------------------------------------------------------------
// refTime (optional, ms): count dry days up to this moment (e.g. start of tomorrow),
// using observed and forecast rain before it. Default: now. Capped at 15 if no rain found.
export function daysSinceRain(hours, refTime = Date.now()) {
  const rainy = hours.filter((h) => (h.precip ?? 0) >= 1 && new Date(h.time).getTime() <= refTime);
  if (!rainy.length) return 15;
  const last = new Date(rainy[rainy.length - 1].time).getTime();
  return Math.floor((refTime - last) / 86400000);
}

export function riskLevel(score) {
  if (score == null) return 'Unknown';
  if (score < 30) return 'Low';
  if (score < 45) return 'Moderate';
  if (score < 65) return 'High';
  return 'Very high';
}

export function hourlyRisk(hour, dryDays) {
  const missing = [];
  if (hour.wind == null) missing.push('wind');
  if (hour.rh == null) missing.push('relative humidity');
  if (dryDays == null) missing.push('days since rain');
  const components = {
    wind: hour.wind == null ? null : round1(0.45 * Math.min(100, (hour.wind / 30) * 100)),
    humidity: hour.rh == null ? null : round1(0.35 * (100 - hour.rh)),
    dryness: dryDays == null ? null : round1(0.2 * Math.min(100, (dryDays / 15) * 100)),
  };
  const score = missing.length
    ? null
    : Math.round(components.wind + components.humidity + components.dryness);
  const reasons = [];
  if (hour.wind != null && hour.wind >= 15) reasons.push(`Wind ${hour.wind} km/h (≥ 15 km/h)`);
  if (hour.rh != null && hour.rh < 35) reasons.push(`Low humidity ${hour.rh}%`);
  if (dryDays != null && dryDays >= 7) reasons.push(`${dryDays} days without rain`);
  return { time: hour.time, score, level: riskLevel(score), components, reasons, missing };
}

export function lowerRiskWindows(hoursToday, dryDays) {
  const windows = [];
  let cur = null;
  for (const h of hoursToday) {
    const hr = new Date(h.time).getHours();
    const r = hourlyRisk(h, dryDays);
    const ok = hr >= 6 && hr < 17 && r.score != null && r.score < 45 && h.wind < 15;
    if (ok) {
      if (!cur) cur = { start: hr, end: hr + 1, maxScore: r.score };
      else {
        cur.end = hr + 1;
        cur.maxScore = Math.max(cur.maxScore, r.score);
      }
    } else if (cur) {
      windows.push(cur);
      cur = null;
    }
  }
  if (cur) windows.push(cur);
  return windows.filter((w) => w.end - w.start >= 2);
}

// Compares 06:00–12:00 with 12:00–18:00 so messages only claim an afternoon rise when
// the data shows one. rises = afternoon mean indicator ≥ morning mean + 5 points.
function compareAfternoon(hours) {
  const avg = (xs) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : null);
  const pick = (from, to, f) =>
    hours
      .filter((h) => { const hr = new Date(h.time).getHours(); return hr >= from && hr < to; })
      .map(f)
      .filter((v) => v != null);
  const morning = avg(pick(6, 12, (h) => h.risk.score));
  const after = avg(pick(12, 18, (h) => h.risk.score));
  const windM = avg(pick(6, 12, (h) => h.wind));
  const windA = avg(pick(12, 18, (h) => h.wind));
  const rhM = avg(pick(6, 12, (h) => h.rh));
  const rhA = avg(pick(12, 18, (h) => h.rh));
  return {
    morningAvg: morning == null ? null : Math.round(morning),
    afternoonAvg: after == null ? null : Math.round(after),
    rises: morning != null && after != null && after >= morning + 5,
    windUp: windM != null && windA != null && windA >= windM + 2,
    rhDown: rhM != null && rhA != null && rhA <= rhM - 5,
  };
}

const localDate = (d) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

// dailySummary(community, weather, dayOffset = 0): 0 = today, 1 = tomorrow (forecast).
export function dailySummary(community, weather, dayOffset = 0) {
  const target = new Date();
  target.setHours(0, 0, 0, 0);
  target.setDate(target.getDate() + dayOffset);
  const dryDays = daysSinceRain(weather.hours, dayOffset === 0 ? Date.now() : target.getTime());
  const targetStr = target.toDateString();
  const hoursToday = weather.hours.filter((h) => new Date(h.time).toDateString() === targetStr);
  const hours = hoursToday.map((h) => ({ ...h, risk: hourlyRisk(h, dryDays) }));
  const windows = lowerRiskWindows(hoursToday, dryDays);
  const scored = hours.filter((h) => h.risk.score != null);
  const peak = scored.reduce((a, b) => (b.risk.score > (a?.risk.score ?? -1) ? b : a), null);
  const missing = hours
    .filter((h) => h.risk.missing.length)
    .map((h) => `${String(new Date(h.time).getHours()).padStart(2, '0')}:00 — ${h.risk.missing.join(', ')}`);
  const afternoon = compareAfternoon(hours);
  const daylight = hours.filter((h) => { const hr = new Date(h.time).getHours(); return hr >= 6 && hr < 17; });
  const maxWind = Math.max(...daylight.map((h) => h.wind ?? -Infinity));
  const rhVals = daylight.map((h) => h.rh).filter((v) => v != null);
  return {
    afternoon,
    daylight: {
      maxWind: Number.isFinite(maxWind) ? maxWind : null,
      minRh: rhVals.length ? Math.min(...rhVals) : null,
    },
    community,
    date: localDate(target),
    dayOffset,
    isForecast: dayOffset > 0,
    dryDays,
    hours,
    windows,
    postpone: windows.length === 0,
    peak: peak && { hour: new Date(peak.time).getHours(), score: peak.risk.score, level: peak.risk.level, wind: peak.wind, rh: peak.rh },
    missing,
    source: weather.source,
    fetchedAt: weather.fetchedAt,
    isDemo: true,
  };
}

// --- messages.js ----------------------------------------------------------
const pad = (h) => `${String(h).padStart(2, '0')}:00`;
const windowText = (w) => `${pad(w.start)}–${pad(w.end)}`;

export function buildCard(summary) {
  const { windows, postpone, peak, dryDays } = summary;
  return {
    status: postpone ? `Postpone burning ${dayWord(summary, 'en')}` : 'Lower relative risk hours available',
    variables: [
      { label: 'Days since rain', value: `${dryDays}` },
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
  if (summary.dryDays >= 7) parts.push(lang === 'es' ? `${summary.dryDays} días sin lluvia` : `${summary.dryDays} days without rain`);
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

// --- bayes.js -------------------------------------------------------------
export function posterior(prior, pEgivenH1, pEgivenH0) {
  const num = pEgivenH1 * prior;
  return num / (num + pEgivenH0 * (1 - prior));
}

export function explainSteps(prior, pEgivenH1, pEgivenH0) {
  const p = posterior(prior, pEgivenH1, pEgivenH0);
  return [
    `Prior P(H1) = ${prior}`,
    `Likelihoods: P(E|H1) = ${pEgivenH1}, P(E|H0) = ${pEgivenH0}`,
    `Posterior P(H1|E) = ${p.toFixed(2)} (illustrative assumptions, not calibrated values)`,
  ];
}

// --- confidence.js --------------------------------------------------------
// Confidence in the INFORMATION about a hotspot, never blame on people.
export const CONFIDENCE_LEVELS = [
  { id: 'satellite_unverified', label: 'Satellite only, unverified', color: '#8a8a8a', text: 'One satellite detection. Could be a fire, a controlled burn or a false detection.' },
  { id: 'community_report_received', label: 'Community report received', color: '#1d5fbf', text: 'A community declaration matches this place and time.' },
  { id: 'corroborated_by_second_source', label: 'Corroborated by a second source', color: '#b88a00', text: 'A second detection (another pass or satellite) within 1 km and 3 h.' },
  { id: 'confirmed_by_authority', label: 'Confirmed by an authority', color: '#6a2c91', text: 'An authority or brigade confirmed it.' },
];

// --- verify.js ------------------------------------------------------------
function km(a, b) {
  const R = 6371;
  const r = (d) => (d * Math.PI) / 180;
  const s = Math.sin(r(b.lat - a.lat) / 2) ** 2 + Math.cos(r(a.lat)) * Math.cos(r(b.lat)) * Math.sin(r(b.lon - a.lon) / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(s));
}

// Declaration window → [start, end] in ms, local time.
function windowOf(d) {
  const [y, m, day] = d.date.split('-').map(Number);
  return [new Date(y, m - 1, day, d.start).getTime(), new Date(y, m - 1, day, d.end).getTime()];
}

// crossCheck(hotspots, declarations, { radiusKm = 2 }) -> one result per hotspot:
// { hotspot, declared, declaration, distanceKm, level, priority, reasons[], corroborations }
export function crossCheck(hotspots, declarations, { radiusKm = 2 } = {}) {
  return hotspots.map((h) => {
    const t = new Date(h.time).getTime();
    const matches = declarations
      .map((d) => ({ d, dist: km(h, d), win: windowOf(d) }))
      .filter((x) => x.dist <= radiusKm && t >= x.win[0] && t <= x.win[1])
      .sort((a, b) => a.dist - b.dist);
    const others = hotspots.filter((o) => o !== h && km(h, o) <= 1 && Math.abs(new Date(o.time).getTime() - t) <= 3 * 3600000);
    const declared = matches.length > 0;
    const level = h.authorityConfirmed
      ? 'confirmed_by_authority'
      : others.length
        ? 'corroborated_by_second_source'
        : declared
          ? 'community_report_received'
          : 'satellite_unverified';
    const reasons = [];
    if (declared) {
      const m = matches[0];
      reasons.push(`Matches a declared ${m.d.type.toLowerCase()} (${m.d.communityName}, ${String(m.d.start).padStart(2, '0')}:00–${String(m.d.end).padStart(2, '0')}:00) ${m.dist.toFixed(1)} km away.`);
    } else {
      reasons.push(`No declaration within ${radiusKm} km and inside its time window.`);
      reasons.push('This does not mean anyone did something wrong: many burns are not declared yet, and satellites also make false detections.');
    }
    if (others.length) reasons.push(`${others.length} other detection(s) within 1 km and 3 h.`);
    if (h.authorityConfirmed) reasons.push(h.note ?? 'Confirmed by an authority.');
    const priority = h.authorityConfirmed ? 'follow_official' : declared ? 'monitor' : others.length ? 'check_first' : 'check';
    return { hotspot: h, declared, declaration: matches[0]?.d ?? null, distanceKm: matches[0]?.dist ?? null, level, priority, reasons, corroborations: others.length };
  });
}

// --- agents.js ------------------------------------------------------------
// runCycle(community) -> steps[] (per contract). Returns the steps of the rule-based pipeline. Each step: { agent, text, status }
// status: 'ok' | 'warn' | 'info'. The UI reveals them one by one.
// Verifier: summarises crossCheck() results near the community (default 15 km).
function verifierSteps(community, ctx) {
  const checks = ctx?.checks;
  if (!checks) {
    return [{ agent: 'Verifier', status: 'info', text: 'No satellite data passed to this cycle.' }];
  }
  const near = checks.filter((c) => km(c.hotspot, community) <= (ctx.radiusKm ?? 15));
  const src = ctx.sourceLabel ? ` (${ctx.sourceLabel})` : '';
  if (!near.length) {
    return [{ agent: 'Verifier', status: 'ok', text: `0 satellite hotspots within ${ctx.radiusKm ?? 15} km of ${community.name}${src}; ${checks.length} in the whole area.` }];
  }
  const declared = near.filter((c) => c.declared).length;
  const undeclared = near.length - declared;
  const corroborated = near.filter((c) => c.level === 'corroborated_by_second_source').length;
  const steps = [
    { agent: 'Verifier', status: 'info', text: `${near.length} satellite hotspot(s) within ${ctx.radiusKm ?? 15} km of ${community.name}${src}: ${declared} planned (declared), ${undeclared} undeclared.` },
  ];
  if (undeclared) {
    steps.push({ agent: 'Verifier', status: 'warn', text: `${undeclared} undeclared hotspot(s)${corroborated ? `, ${corroborated} corroborated by a second detection` : ''}: ask the Willaq to check locally. A hotspot is not a confirmed fire and implies no blame.` });
  }
  return steps;
}

// runCycle(community, ctx?) — ctx = { checks: crossCheck(...) results, sourceLabel, radiusKm } (optional).
export async function runCycle(community, ctx) {
  const weather = await fetchHourly(community.lat, community.lon);
  const summary = dailySummary(community, weather);
  const steps = [
    { agent: 'Forecaster', status: 'info', text: `Fetched ${weather.hours.length} hourly records for ${community.name} (${weather.source}).` },
    { agent: 'Forecaster', status: 'info', text: `${summary.dryDays} days since last rain ≥ 1 mm. Peak indicator ${summary.peak?.score ?? 'n/a'}/100 at ${summary.peak ? pad(summary.peak.hour) : 'n/a'}.` },
    ...verifierSteps(community, ctx),
    summary.missing.length
      ? { agent: 'Critic', status: 'warn', text: `Incomplete data: ${summary.missing.join('; ')}. Those hours are excluded from lower-risk windows.` }
      : { agent: 'Critic', status: 'ok', text: 'No missing variables today.' },
    { agent: 'Critic', status: 'warn', text: 'Weights are unvalidated assumptions; treat the indicator as experimental.' },
    { agent: 'Communicator', status: 'ok', text: summary.postpone ? 'Message: postpone burning today. Radio script and SMS ready.' : `Message: lower relative risk ${summary.windows.map(windowText).join(', ')}. Radio script and SMS ready.` },
  ];
  return steps;
}
