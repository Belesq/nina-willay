// 1080 × 1350 poster ("06:00 vs 14:00" + what to do), the same SVG for the Telegram PNG and the web download.
import { avoidAllDay, avoidRanges, whyLine } from './prevention.js';
import { compareSvg, countsLine } from './explain.js';

const esc = (s) => String(s).replace(/[<>&"]/g, (c) => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;' })[c]);
const hh = (h) => String(h).padStart(2, '0');

/** Wraps text into lines of at most `n` characters (word boundaries). */
export function wrap(text, n) {
  const out = [];
  let line = '';
  for (const w of String(text).split(/\s+/)) {
    if ((line + ' ' + w).trim().length > n) { if (line) out.push(line); line = w; } else line = (line + ' ' + w).trim();
  }
  if (line) out.push(line);
  return out;
}

/** Big headline: "EVITE EL FUEGO 11–18 h", "HOY EVITE TODO USO DE FUEGO" or the low-danger text. */
export function posterHeadline(summary, lang = 'es') {
  const es = lang !== 'en';
  if (avoidAllDay(summary)) return es ? 'HOY EVITE TODO USO DE FUEGO' : 'AVOID ANY FIRE USE TODAY';
  const r = avoidRanges(summary);
  if (!r.length) return es ? 'PELIGRO BAJO HOY: IGUAL, CUIDADO' : 'LOW DANGER TODAY: STILL TAKE CARE';
  const spans = r.map((x) => `${hh(x.start)}–${hh(x.end)}`).join(', ');
  return es ? `EVITE EL FUEGO ${spans} h` : `AVOID FIRE ${spans} h`;
}

const PICTOS = [
  ['firebreak', '<path d="M4 30 L12 14 L20 30 L28 14 L36 30 L44 14" fill="none" stroke="#b4271b" stroke-width="4" stroke-linejoin="round"/><path d="M4 40 H44" stroke="#1d1712" stroke-width="5" stroke-dasharray="6 4"/>'],
  ['water', '<path d="M10 12 H34 L31 42 H13 Z" fill="#1f5f9e"/><path d="M24 4 C28 9 31 12 31 15 A7 7 0 0 1 17 15 C17 12 20 9 24 4 Z" fill="#6fa8dc" transform="translate(14 0) scale(.6)"/>'],
  ['never', '<circle cx="17" cy="12" r="6" fill="#1d1712"/><path d="M8 44 C8 28 26 28 26 44 Z" fill="#1d1712"/><path d="M36 22 C40 28 42 32 38 38 C34 42 28 40 28 34 C28 30 32 28 36 22 Z" fill="#d9481c"/>'],
  ['willaq', '<circle cx="16" cy="12" r="6" fill="#1d1712"/><path d="M6 44 C6 28 26 28 26 44 Z" fill="#1d1712"/><path d="M32 14 Q38 22 32 30 M37 9 Q46 22 37 35" fill="none" stroke="#1d1712" stroke-width="3" stroke-linecap="round"/>'],
];
const PICTO_TXT = {
  es: { firebreak: 'Haga cortafuego', water: 'Tenga agua', never: 'Nunca deje el fuego solo', willaq: 'Avise al Willaq' },
  en: { firebreak: 'Make a firebreak', water: 'Keep water', never: 'Never leave fire alone', willaq: 'Tell the Willaq' },
};

export function posterSvg(summary, cmp, lang = 'es') {
  const es = lang !== 'en';
  const L = es ? 'es' : 'en';
  const head = posterHeadline(summary, lang);
  // One line when it fits (DejaVu Sans Bold capitals ≈ 0.68 em wide), otherwise two balanced lines.
  const headLines = head.length <= 24 ? [head] : wrap(head, Math.ceil(head.length / 2) + 2);
  const longest = Math.max(...headLines.map((l) => l.length));
  const headSize = Math.min(96, Math.floor(1000 / (0.68 * longest)));
  const band = 50 + headLines.length * (headSize + 14);
  const parts = ['<rect width="1080" height="1350" fill="#fffaf0"/>', `<rect width="1080" height="${band}" fill="#8f1f14"/>`];
  headLines.forEach((l, i) => parts.push(`<text x="540" y="${28 + (i + 1) * (headSize + 14) - 14}" font-size="${headSize}" font-weight="700" text-anchor="middle" fill="#ffffff">${esc(l)}</text>`));
  let y = band + 60;
  parts.push(`<text x="540" y="${y}" font-size="44" font-weight="700" text-anchor="middle" fill="#1d1712">${esc(summary.community.name)} · ${esc(summary.date)}</text>`);
  y += 30;
  if (cmp) {
    // Reuse the compare drawing, scaled into the poster (its own width/height removed).
    const inner = compareSvg(cmp, { lang, community: summary.community.name, date: summary.date }).replace(/ width="730" height="300"/, '')
      .replace(/<text [^>]*font-size="17"[^>]*>.*?<\/text>/, '') // its own headline (the poster has one)
      .replace(/<text [^>]*font-size="11"[^>]*>.*?<\/text>/, ''); // its footer (the poster has one)
    parts.push(inner.replace('<svg ', `<svg x="20" y="${y}" width="1040" height="427" `));
    y += 450;
    parts.push(`<text x="540" y="${y}" font-size="30" font-weight="700" text-anchor="middle" fill="#1d1712">${esc(countsLine(cmp, lang))}</text>`);
    y += 40;
  }
  // "Why" line, wrapped.
  for (const l of wrap(whyLine(summary, L), 52)) { y += 42; parts.push(`<text x="60" y="${y}" font-size="34" fill="#1d1712">${esc(l)}</text>`); }
  y += 40;
  // Four pictograms.
  PICTOS.forEach(([k, path], i) => {
    const x = 40 + i * 255;
    parts.push(`<g transform="translate(${x + 70} ${y}) scale(2.4)">${path}</g>`);
    wrap(PICTO_TXT[L][k], 14).forEach((l, j) => parts.push(`<text x="${x + 127}" y="${y + 150 + j * 34}" font-size="28" font-weight="700" text-anchor="middle" fill="#1d1712">${esc(l)}</text>`));
  });
  parts.push(`<text x="540" y="1268" font-size="26" text-anchor="middle" fill="#1d1712">${es ? 'Indicador experimental. No garantiza seguridad. Siga las normas y a las autoridades locales.' : 'Experimental indicator. Does not guarantee safety. Follow local rules and authorities.'}</text>`);
  parts.push(`<rect y="1290" width="1080" height="60" fill="#1d1712"/><text x="540" y="1330" font-size="28" text-anchor="middle" fill="#ffffff">${es ? 'Ilustración con datos reales · no es un permiso · ninawillay' : 'Illustration with real data · not a permit · ninawillay'}</text>`);
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1080 1350" width="1080" height="1350" font-family="DejaVu Sans, Arial, sans-serif">${parts.join('')}</svg>`;
}
