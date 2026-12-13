import { limaHour } from '../engine/time.js';
import { avoidAllDay, avoidRanges, span } from './prevention.js';
// Builds a printable A5 (148 × 210 mm) SVG card from a daily summary. Icon-first, minimal text.
// Units in the viewBox are millimetres.

const esc = (s) =>
  String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const pad = (h) => String(h).padStart(2, '0');

const GREEN = '#2f7d4f';
const RED = '#b3261e';
const GREY = '#d9d2c8';
const INK = '#2a1f17';

function sector(cx, cy, r0, r1, h) {
  const gap = 0.012;
  const a0 = (h / 24) * 2 * Math.PI - Math.PI / 2 + gap;
  const a1 = ((h + 1) / 24) * 2 * Math.PI - Math.PI / 2 - gap;
  const p = (r, a) => `${(cx + r * Math.cos(a)).toFixed(2)} ${(cy + r * Math.sin(a)).toFixed(2)}`;
  return `M ${p(r1, a0)} A ${r1} ${r1} 0 0 1 ${p(r1, a1)} L ${p(r0, a1)} A ${r0} ${r0} 0 0 0 ${p(r0, a0)} Z`;
}

function windStrokes(maxWind) {
  if (maxWind == null) return 0;
  if (maxWind < 15) return 1;
  if (maxWind < 25) return 2;
  return 3;
}

function dropLevel(minRh) {
  if (minRh == null) return null;
  if (minRh >= 50) return 'full';
  if (minRh >= 30) return 'half';
  return 'empty';
}

export function a5Classification(summary) {
  const inWindow = (hr) => summary.windows.some((w) => hr >= w.start && hr < w.end);
  const hours = Array.from({ length: 24 }, (_, hr) => {
    const h = summary.hours.find((x) => limaHour(x.time) === hr);
    if (inWindow(hr)) return 'lower';
    // Daytime hours outside the lowest-spread window are 'avoid fire' (red), matching the text on the card.
    if (hr >= 6 && hr < 18) return 'higher';
    if (h?.risk.score != null && h.risk.score >= 45) return 'higher';
    return 'other';
  });
  return {
    hours,
    strokes: windStrokes(summary.daylight?.maxWind),
    drop: dropLevel(summary.daylight?.minRh),
  };
}

// Card text in English and Spanish (the community copy is printed in the selected interface language).
const A5_TEXT = {
  en: {
    avoidAll: 'AVOID ANY FIRE USE TODAY', avoid: 'AVOID FIRE', ifFire: 'If fire is used anyway, lowest spread (information, not authorization):', title: 'Nina Willay card', hours: 'Hours: Cusco time (UTC−5)',
    experimental: 'EXPERIMENTAL', demo: 'DEMO DATA', real: 'REAL DATA, OPEN-METEO',
    legendLow: 'lowest spread (not a permit)', legendHigh: 'avoid fire', legendNight: 'night / other',
    firebreak: 'Firebreak', willaq: 'Tell Willaq', water: 'Water + soil',
    disclaimer: 'Experimental indicator. Does not guarantee safety. Follow local rules and authorities.',
  },
  es: {
    avoidAll: 'EVITE TODO USO DE FUEGO HOY', avoid: 'EVITE FUEGO', ifFire: 'Si se usa fuego de todos modos, menor propagación (información, no autorización):', title: 'Tarjeta Nina Willay', hours: 'Horas: hora de Cusco (UTC−5)',
    experimental: 'EXPERIMENTAL', demo: 'DEMO', real: 'DATOS REALES, OPEN-METEO',
    legendLow: 'menor propagación (no es permiso)', legendHigh: 'evite fuego', legendNight: 'noche / otro',
    firebreak: 'Cortafuego', willaq: 'Avise al Willaq', water: 'Agua + tierra',
    disclaimer: 'Indicador experimental. No garantiza seguridad. Siga las normas y a las autoridades locales.',
  },
};
export const A5_KEYS = A5_TEXT;

/**
 * contact (optional): { bot, qr } where qr = { size, data } from qrcode's QRCode.create(url).modules.
 * Adds a small 'Consultas: Telegram @bot → /calca' line and the QR (generated locally, no image host).
 */
export function buildA5Svg(summary, lang = 'en', contact = null) {
  const T = A5_TEXT[lang] ?? A5_TEXT.en;
  const { hours, strokes, drop } = a5Classification(summary);
  const name = esc(summary.community.name);
  // Hours to avoid first; the lowest-spread hours only as a small secondary line.
  const all = avoidAllDay(summary);
  const status = all ? T.avoidAll : `${T.avoid} ${avoidRanges(summary).map(span).join(' · ')}`;
  const secondary = all ? '' : `${T.ifFire} ${summary.windows.map(span).join(' · ')}`;
  const cx = 74, cy = 90;

  const segs = hours
    .map((k, hr) => `<path d="${sector(cx, cy, 22, 35, hr)}" fill="${k === 'lower' ? GREEN : k === 'higher' ? RED : GREY}"/>`)
    .join('');
  const labels = [0, 6, 12, 18]
    .map((hr) => {
      const a = (hr / 24) * 2 * Math.PI - Math.PI / 2;
      return `<text x="${(cx + 40 * Math.cos(a)).toFixed(1)}" y="${(cy + 40 * Math.sin(a) + 1.6).toFixed(1)}" font-size="4.5" text-anchor="middle" fill="${INK}">${pad(hr)}</text>`;
    })
    .join('');

  // Sun (midday, bottom) and moon (midnight, top) inside the ring.
  const sun = `<g transform="translate(${cx} ${cy + 13})"><circle r="3" fill="#e0a100"/>${[0, 45, 90, 135, 180, 225, 270, 315]
    .map((d) => `<line x1="0" y1="-4.2" x2="0" y2="-5.6" stroke="#e0a100" stroke-width="0.8" transform="rotate(${d})"/>`)
    .join('')}</g>`;
  const moon = `<path transform="translate(${cx} ${cy - 13})" d="M 1.5 -3.2 A 3.4 3.4 0 1 0 1.5 3.2 A 2.6 2.6 0 1 1 1.5 -3.2 Z" fill="#6b5d52"/>`;

  // Wind arrow with 1–3 speed strokes.
  const wx = 18, wy = 152;
  const windLines = Array.from({ length: strokes }, (_, i) =>
    `<line x1="${wx}" y1="${wy - 6 + i * 6}" x2="${wx + 14}" y2="${wy - 6 + i * 6}" stroke="${INK}" stroke-width="1.6" stroke-linecap="round"/>`
  ).join('');
  const wind = `<g>${windLines}<line x1="${wx + 18}" y1="${wy}" x2="${wx + 40}" y2="${wy}" stroke="${INK}" stroke-width="2.2" stroke-linecap="round"/><path d="M ${wx + 40} ${wy - 4.5} L ${wx + 47} ${wy} L ${wx + 40} ${wy + 4.5} Z" fill="${INK}"/></g>
    <text x="${wx + 24}" y="${wy + 13}" font-size="4" text-anchor="middle" fill="${INK}">${summary.daylight?.maxWind != null ? `${lang === 'es' ? 'máx' : 'max'} ${Math.round(summary.daylight.maxWind)} km/h` : (lang === 'es' ? 'viento s/d' : 'wind n/a')}</text>`;

  // Humidity drop: full / half / empty.
  const dx = 110, dy = 152;
  const dropPath = `M ${dx} ${dy - 11} C ${dx + 3} ${dy - 6}, ${dx + 8} ${dy - 1}, ${dx + 8} ${dy + 3} A 8 8 0 0 1 ${dx - 8} ${dy + 3} C ${dx - 8} ${dy - 1}, ${dx - 3} ${dy - 6}, ${dx} ${dy - 11} Z`;
  const fillY = drop === 'full' ? dy - 12 : drop === 'half' ? dy + 1 : dy + 12;
  const humidity = `<defs><clipPath id="dropclip"><path d="${dropPath}"/></clipPath></defs>
    <rect x="${dx - 9}" y="${fillY}" width="18" height="${dy + 12 - fillY}" fill="#2a6fb0" clip-path="url(#dropclip)"/>
    <path d="${dropPath}" fill="none" stroke="#2a6fb0" stroke-width="1.2"/>
    <text x="${dx}" y="${dy + 16}" font-size="4" text-anchor="middle" fill="${INK}">${summary.daylight?.minRh != null ? `min ${summary.daylight.minRh}% ${lang === 'es' ? 'humedad' : 'humidity'}` : (lang === 'es' ? 'humedad s/d' : 'humidity n/a')}</text>`;

  // Checklist icons.
  const box = (x, y) => `<rect x="${x}" y="${y}" width="6" height="6" rx="1" fill="none" stroke="${INK}" stroke-width="0.8"/>`;
  const firebreak = (x, y) =>
    `<path d="M ${x} ${y + 8} L ${x + 4} ${y} L ${x + 8} ${y + 8} L ${x + 12} ${y} L ${x + 16} ${y + 8}" fill="none" stroke="${RED}" stroke-width="1.2"/><line x1="${x}" y1="${y + 11}" x2="${x + 16}" y2="${y + 11}" stroke="${INK}" stroke-width="1.6" stroke-dasharray="2 1.2"/>`;
  const willaq = (x, y) =>
    `<circle cx="${x + 5}" cy="${y + 2.5}" r="2.5" fill="${INK}"/><path d="M ${x + 1} ${y + 12} Q ${x + 5} ${y + 4} ${x + 9} ${y + 12} Z" fill="${INK}"/><path d="M ${x + 11} ${y + 1} Q ${x + 14} ${y + 4} ${x + 11} ${y + 7} M ${x + 13.5} ${y - 0.5} Q ${x + 17.5} ${y + 4} ${x + 13.5} ${y + 8.5}" fill="none" stroke="${INK}" stroke-width="0.8"/>`;
  const water = (x, y) =>
    `<path d="M ${x + 1} ${y + 2} L ${x + 11} ${y + 2} L ${x + 9.5} ${y + 12} L ${x + 2.5} ${y + 12} Z" fill="#2a6fb0"/><path d="M ${x + 13} ${y} L ${x + 13} ${y + 8} M ${x + 11} ${y + 8} L ${x + 15} ${y + 8} L ${x + 14} ${y + 12} L ${x + 12} ${y + 12} Z" fill="#8a5a2b" stroke="#8a5a2b" stroke-width="0.8"/>`;
  const items = [
    [T.firebreak, firebreak],
    [T.willaq, willaq],
    [T.water, water],
  ]
    .map(([label, icon], i) => {
      const x = 12 + i * (contact ? 37 : 45);
      return `<g>${icon(x + 8, contact ? 177 : 179)}${box(x, contact ? 191 : 194)}<text x="${x + 9}" y="${contact ? 196 : 199}" font-size="${contact ? 3.6 : 4.2}" fill="${INK}">${label}</text><text x="${x + 2}" y="${contact ? 180 : 182}" font-size="5" font-weight="700" fill="${INK}">${i + 1}</text></g>`;
    })
    .join('');

  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="148mm" height="210mm" viewBox="0 0 148 210" font-family="Arial, Helvetica, sans-serif">
  <title>${T.title} — ${name} — ${summary.date}</title>
  <rect width="148" height="210" fill="#ffffff"/>
  <text x="10" y="14" font-size="6" font-weight="700" fill="${INK}">NINA WILLAY</text>
  <text x="138" y="14" font-size="5" text-anchor="end" fill="${INK}">${summary.date}</text>
  <text x="138" y="19" font-size="3" text-anchor="end" fill="${INK}">${T.hours}</text>
  <text x="10" y="27" font-size="10" font-weight="700" fill="${INK}">${name}</text>
  <text x="138" y="27" font-size="3.2" text-anchor="end" fill="#5c4500">${T.experimental}${summary.isDemo ? ` · ${T.demo}` : ` · ${T.real}`}</text>
  <rect x="10" y="31" width="128" height="10.5" rx="3" fill="${RED}"/>
  <text x="74" y="38.2" font-size="${status.length > 34 ? 4.2 : 5}" font-weight="700" text-anchor="middle" fill="#fff">${esc(status)}</text>
  ${secondary ? `<text x="74" y="45.6" font-size="3.1" text-anchor="middle" fill="${INK}">${esc(secondary)}</text>` : ''}
  ${segs}
  ${labels}
  ${sun}
  ${moon}
  <g transform="translate(10 135)">
    <rect width="5" height="4" fill="${GREEN}"/><text x="7" y="3.4" font-size="3.2" fill="${INK}">${T.legendLow}</text>
    <rect x="62" width="5" height="4" fill="${RED}"/><text x="69" y="3.4" font-size="3.2" fill="${INK}">${T.legendHigh}</text>
    <rect x="94" width="5" height="4" fill="${GREY}"/><text x="101" y="3.4" font-size="3.2" fill="${INK}">${T.legendNight}</text>
  </g>
  ${wind}
  ${humidity}
  <line x1="10" y1="172" x2="138" y2="172" stroke="${GREY}" stroke-width="0.4"/>
  ${items}
  ${contact ? contactBlock(contact, lang, INK) : ''}
  <text x="74" y="206.5" font-size="2.9" text-anchor="middle" fill="${INK}">${T.disclaimer}</text>
</svg>`;
}

export function downloadA5Svg(summary, lang = 'en', contact = null) {
  const svg = buildA5Svg(summary, lang, contact);
  const url = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml' }));
  const a = document.createElement('a');
  a.href = url;
  a.download = `nina-willay-card-${summary.community.id}-${summary.date}.svg`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/** QR modules as one SVG path in a 17 mm square at the bottom right, plus the contact line. */
function contactBlock({ bot, qr }, lang, ink) {
  const line = `${lang === 'es' ? 'Consultas' : 'Questions'}: Telegram @${esc(bot)} → /calca`;
  let qrSvg = '';
  if (qr?.size) {
    const S = 17, x0 = 121, y0 = 175, m = S / qr.size;
    let d = '';
    for (let r = 0; r < qr.size; r++) for (let c = 0; c < qr.size; c++) if (qr.data[r * qr.size + c]) d += `M${(x0 + c * m).toFixed(3)} ${(y0 + r * m).toFixed(3)}h${m.toFixed(3)}v${m.toFixed(3)}h-${m.toFixed(3)}z`;
    qrSvg = `<rect x="${x0 - 1}" y="${y0 - 1}" width="${S + 2}" height="${S + 2}" fill="#fff"/><path d="${d}" fill="${ink}"/>`;
  }
  return `${qrSvg}<text x="10" y="202" font-size="3.2" font-weight="700" fill="${ink}">${line}</text>`;
}
