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
  // 7 past days (dry) + today, hourly.
  for (let d = -7; d <= 0; d++) {
    for (let h = 0; h < 24; h++) {
      const t = new Date(today);
      t.setDate(t.getDate() + d);
      t.setHours(h);
      const day = Math.sin(((h - 9) / 24) * 2 * Math.PI); // peaks ~15:00
      const wind = Math.max(2, (12 + 11 * day) * windiness + (rand() - 0.5) * 4);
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
export function daysSinceRain(hours) {
  const now = Date.now();
  const rainy = hours.filter((h) => (h.precip ?? 0) >= 1 && new Date(h.time).getTime() <= now);
  if (!rainy.length) return 15;
  const last = new Date(rainy[rainy.length - 1].time).getTime();
  return Math.floor((now - last) / 86400000);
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

export function dailySummary(community, weather) {
  const dryDays = daysSinceRain(weather.hours);
  const today = new Date().toDateString();
  const hoursToday = weather.hours.filter((h) => new Date(h.time).toDateString() === today);
  const hours = hoursToday.map((h) => ({ ...h, risk: hourlyRisk(h, dryDays) }));
  const windows = lowerRiskWindows(hoursToday, dryDays);
  const scored = hours.filter((h) => h.risk.score != null);
  const peak = scored.reduce((a, b) => (b.risk.score > (a?.risk.score ?? -1) ? b : a), null);
  const missing = hours
    .filter((h) => h.risk.missing.length)
    .map((h) => `${String(new Date(h.time).getHours()).padStart(2, '0')}:00 — ${h.risk.missing.join(', ')}`);
  return {
    community,
    date: new Date().toISOString().slice(0, 10),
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
    status: postpone ? 'Postpone burning today' : 'Lower relative risk hours available',
    variables: [
      { label: 'Days since rain', value: `${dryDays}` },
      { label: 'Peak wind', value: peak ? `${peak.wind} km/h at ${pad(peak.hour)}` : 'n/a' },
      { label: 'Humidity at peak', value: peak?.rh != null ? `${peak.rh}%` : 'n/a' },
      { label: 'Peak indicator', value: peak ? `${peak.score}/100 (${peak.level})` : 'n/a' },
    ],
    why: postpone
      ? 'No block of 2+ hours between 06:00 and 17:00 has an indicator under 45 and wind under 15 km/h.'
      : `Between ${windows.map(windowText).join(' and ')} the indicator stays under 45 and wind under 15 km/h. Afternoon wind rises and humidity drops.`,
    uncertainty:
      'Weights are unvalidated assumptions. Forecasts can change; local wind in valleys can differ from the grid forecast.' +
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

export function buildRadioScript(summary, lang = 'en') {
  const name = summary.community.name;
  const w = summary.windows.map(windowText);
  if (lang === 'es') {
    return summary.postpone
      ? `Atención, comunidad de ${name}. Hoy hay viento fuerte y aire seco: lleva ${summary.dryDays} días sin lluvia. Nina Willay recomienda posponer las quemas hoy. Si ve fuego fuera de control, avise de inmediato a su autoridad comunal y a los bomberos. Este es un indicador experimental: no garantiza seguridad. Siga las normas y a las autoridades locales.`
      : `Atención, comunidad de ${name}. Hoy las horas de menor riesgo relativo para quemar son de ${w.join(' y ')}. Por la tarde sube el viento y baja la humedad: no queme después del mediodía. Avise a sus vecinos, haga una línea cortafuego y tenga agua lista. Este es un indicador experimental: no garantiza seguridad. Siga las normas y a las autoridades locales.`;
  }
  return summary.postpone
    ? `Attention, ${name} community. Today there is strong wind and dry air: ${summary.dryDays} days without rain. Nina Willay recommends postponing burns today. If you see a fire out of control, tell your community authority and firefighters right away. This is an experimental indicator: it does not guarantee safety. Follow local rules and authorities.`
    : `Attention, ${name} community. Today the lower relative risk hours for burning are ${w.join(' and ')}. In the afternoon the wind rises and humidity drops: do not burn after midday. Tell your neighbours, clear a firebreak and keep water ready. This is an experimental indicator: it does not guarantee safety. Follow local rules and authorities.`;
}

export function buildSMS(summary) {
  const name = summary.community.name;
  return summary.postpone
    ? `NINA WILLAY ${name} ${summary.date}: POSTPONE burning today. Strong wind, ${summary.dryDays} days no rain. Experimental, not a safety guarantee.`
    : `NINA WILLAY ${name} ${summary.date}: lower relative risk ${summary.windows.map(windowText).join(', ')}. No burning after 12:00. Warn neighbours, keep water. Experimental.`;
}

export function quechuaFragments(summary) {
  // TEMP AUDIO placeholders until native-speaker recordings exist.
  return [
    { id: 'greeting', file: '/audio/greeting.mp3', es: `Atención, comunidad de ${summary.community.name}.`, en: `Attention, ${summary.community.name} community.`, qu: '(pending native speaker)', temp: true },
    { id: summary.postpone ? 'postpone' : 'window', file: `/audio/${summary.postpone ? 'postpone' : 'window'}.mp3`, es: summary.postpone ? 'Hoy posponga la quema.' : 'Queme solo en las horas indicadas.', en: summary.postpone ? 'Postpone burning today.' : 'Burn only in the indicated hours.', qu: '(pending native speaker)', temp: true },
  ];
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

// --- agents.js ------------------------------------------------------------
// runCycle(community) -> steps[] (per contract). Returns the steps of the rule-based pipeline. Each step: { agent, text, status }
// status: 'ok' | 'warn' | 'info'. The UI reveals them one by one.
export async function runCycle(community) {
  const weather = await fetchHourly(community.lat, community.lon);
  const summary = dailySummary(community, weather);
  const steps = [
    { agent: 'Forecaster', status: 'info', text: `Fetched ${weather.hours.length} hourly records for ${community.name} (${weather.source}).` },
    { agent: 'Forecaster', status: 'info', text: `${summary.dryDays} days since last rain ≥ 1 mm. Peak indicator ${summary.peak?.score ?? 'n/a'}/100 at ${summary.peak ? pad(summary.peak.hour) : 'n/a'}.` },
    { agent: 'Verifier', status: 'info', text: 'No satellite hotspots checked in this cycle (FIRMS replay not connected in the demo engine).' },
    summary.missing.length
      ? { agent: 'Critic', status: 'warn', text: `Incomplete data: ${summary.missing.join('; ')}. Those hours are excluded from lower-risk windows.` }
      : { agent: 'Critic', status: 'ok', text: 'No missing variables today.' },
    { agent: 'Critic', status: 'warn', text: 'Weights are unvalidated assumptions; treat the indicator as experimental.' },
    { agent: 'Communicator', status: 'ok', text: summary.postpone ? 'Message: postpone burning today. Radio script and SMS ready.' : `Message: lower relative risk ${summary.windows.map(windowText).join(', ')}. Radio script and SMS ready.` },
  ];
  return steps;
}
