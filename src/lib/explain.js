// "¿Por qué la tarde es peligrosa?" — one SVG builder shared by the web explainer and the Telegram PNG,
// driven by today's real hourly data. The fire automaton is an ILLUSTRATIVE model, not a fire simulation.
import { limaDateStr, limaHour } from '../engine/time.js';
import { fineFuelMoisture, slopeSpreadFactor } from '../engine/terrain.js';
import { rng } from '../engine/logistic.js';
import { dec } from './num.js';

export const SEED = 2026;
export const GRID_W = 14; // cells along the slope (uphill)
export const GRID_H = 5; // cells across the slope
export const TICKS = 12;
export const DEFAULT_SLOPE_DEG = 15; // used only when the elevation service fails; labelled in the UI

/** Real numbers for one Lima hour of the day: temperature, humidity, gust, estimated fine dead fuel moisture. */
export function hourData(hours, date, hour) {
  const h = (hours ?? []).find((x) => limaDateStr(x.time) === date && limaHour(x.time) === hour);
  if (!h) return null;
  const gust = Number.isFinite(h.gust) ? h.gust : h.wind;
  const emc = fineFuelMoisture(h.temp, h.rh);
  if (!Number.isFinite(gust) || emc == null || !Number.isFinite(h.rh)) return null;
  return { hour, temp: h.temp, rh: Math.round(h.rh), gust: Math.round(gust), emc: Math.round(emc * 10) / 10 };
}

const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const mix = (a, b, t) => Math.round(a + (b - a) * t);

/** Grass colour from EMC: ≥ 20 % green, ≤ 6 % straw yellow, linear in between. */
export function grassColor(emc) {
  const t = clamp((20 - emc) / 14, 0, 1);
  return `rgb(${mix(74, 222, t)},${mix(140, 184, t)},${mix(62, 70, t)})`;
}

/**
 * Ignition probability per neighbour per tick (illustrative):
 *   base = 0.08 + 0.6 × dryness, dryness = clamp((20 − EMC) / 16, 0, 1)
 *   uphill neighbour: base × (1 + gust/30) × 2^(slope/10)  [McArthur's rule, S30]
 *   across the slope: base; downhill: base × 0.5; every probability capped at 0.97.
 */
export function spreadProbs({ emc, gust }, slopeDeg) {
  const dryness = clamp((20 - emc) / 16, 0, 1);
  const base = 0.08 + 0.6 * dryness;
  const up = base * (1 + gust / 30) * slopeSpreadFactor(slopeDeg);
  return { up: clamp(up, 0, 0.97), across: clamp(base, 0, 0.97), down: clamp(base * 0.5, 0, 0.97) };
}

/** Seeded cellular automaton on the slope grid. Returns per-tick states (0 grass, 1 burning, 2 burned) and the burned count. */
export function runFire(probs, { seed = SEED, ticks = TICKS, w = GRID_W, h = GRID_H } = {}) {
  const rand = rng(seed);
  let g = Array.from({ length: w * h }, () => 0);
  g[0 * h + Math.floor(h / 2)] = 1; // spark at the foot of the slope, middle row
  const frames = [g.slice()];
  for (let t = 0; t < ticks; t++) {
    const next = g.slice();
    for (let i = 0; i < w; i++) {
      for (let j = 0; j < h; j++) {
        if (g[i * h + j] !== 1) continue;
        next[i * h + j] = 2;
        const tryIgnite = (ii, jj, p) => {
          if (ii < 0 || ii >= w || jj < 0 || jj >= h) return;
          const k = ii * h + jj;
          if (g[k] === 0 && next[k] === 0 && rand() < p) next[k] = 1;
        };
        tryIgnite(i + 1, j, probs.up);
        tryIgnite(i - 1, j, probs.down);
        tryIgnite(i, j + 1, probs.across);
        tryIgnite(i, j - 1, probs.across);
      }
    }
    g = next;
    frames.push(g.slice());
  }
  const burned = g.filter((x) => x > 0).length;
  return { frames, burned, total: w * h };
}

/** Same seeded fire at two hours. Only the two counts are reported, never a quotient (the model is illustrative). */
export function compareHours(hours, date, slopeDeg, a = 6, b = 14) {
  const da = hourData(hours, date, a);
  const db = hourData(hours, date, b);
  if (!da || !db) return null;
  const fa = runFire(spreadProbs(da, slopeDeg));
  const fb = runFire(spreadProbs(db, slopeDeg));
  return { a: { ...da, burned: fa.burned, frame: fa.frames.at(-1) }, b: { ...db, burned: fb.burned, frame: fb.frames.at(-1) }, total: fa.total };
}

const esc = (s) => String(s).replace(/[<>&"]/g, (c) => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;' })[c]);

// Geometry of the cross-section (viewBox 360 × 220).
const SLOPE = { x0: 212, y0: 176, x1: 350, y1: 58 };
function cellXY(i, j) {
  // Rows sit on the slope face: along the slope by i, into the hillside (perpendicular) by j.
  const f = 0.18 + ((i + 0.5) / GRID_W) * 0.74;
  return { x: SLOPE.x0 + (SLOPE.x1 - SLOPE.x0) * f + 2 + j * 3.9, y: SLOPE.y0 + (SLOPE.y1 - SLOPE.y0) * f + 2 + j * 4.6 };
}
const CELL_FILL = (state, grass) => (state === 1 ? '#ff7a1a' : state === 2 ? '#3b2a20' : grass);

function grid(frame, grass, dx = 0, dy = 0, part = true) {
  let out = '';
  for (let i = 0; i < GRID_W; i++) for (let j = 0; j < GRID_H; j++) {
    const { x, y } = cellXY(i, j);
    out += `<rect x="${(x + dx - 3.6).toFixed(1)}" y="${(y + dy - 3).toFixed(1)}" width="7.2" height="5.6" rx="1.5" fill="${CELL_FILL(frame ? frame[i * GRID_H + j] : 0, grass)}"${part ? ' data-part="grass"' : ''}/>`;
  }
  return out;
}

const T = {
  es: { gust: 'ráfaga', rh: 'humedad', emc: 'pasto seco', illus: 'ILUSTRATIVO', village: 'pueblo' },
  en: { gust: 'gust', rh: 'humidity', emc: 'dry grass', illus: 'ILLUSTRATIVE', village: 'village' },
};

/**
 * The valley cross-section for one hour, drawn up to `step` (1–5): sun, upslope wind, humidity, grass, fire.
 * d = hourData(...); fire = frame from runFire (step 5 only).
 */
export function sceneSvg(d, step, { lang = 'es', fire = null, slopeDeg = DEFAULT_SLOPE_DEG } = {}) {
  const t = T[lang === 'en' ? 'en' : 'es'];
  const f = clamp((d.hour - 6) / 12, 0, 1);
  const sunX = 30 + f * 300;
  const sunY = 150 - Math.sin(Math.PI * f) * 125;
  const sky = f < 0.06 || f > 0.94 ? '#f6d7b0' : '#cde3f2';
  const grass = step >= 4 ? grassColor(d.emc) : '#5b8c4a';
  const parts = [];
  parts.push(`<rect width="360" height="220" fill="${sky}"/>`);
  parts.push(`<circle cx="${sunX.toFixed(1)}" cy="${sunY.toFixed(1)}" r="13" fill="#f2a900"/>`);
  // Mountains on both sides, valley floor and village.
  parts.push('<path d="M0 30 L60 52 L150 176 L0 176 Z" fill="#8a7a5c"/>');
  parts.push(`<path d="M${SLOPE.x0} ${SLOPE.y0} L${SLOPE.x1} ${SLOPE.y1} L360 50 L360 176 Z" fill="#9b8a66" data-part="slope"/>`);
  parts.push('<rect x="0" y="176" width="360" height="44" fill="#b89b6a"/>');
  parts.push('<g fill="#efe4cf" stroke="#5a4632" stroke-width="1"><rect x="160" y="164" width="14" height="12"/><rect x="180" y="160" width="16" height="16"/></g><g fill="#a3341c"><path d="M158 164 L167 156 L176 164 Z"/><path d="M178 160 L188 151 L198 160 Z"/></g>');
  parts.push(`<text x="178" y="200" font-size="9" text-anchor="middle" fill="#3b2a20">${t.village}</text>`);
  if (step >= 1) {
    // Sun heats the slope: warm overlay stronger at midday.
    parts.push(`<path d="M${SLOPE.x0} ${SLOPE.y0} L${SLOPE.x1} ${SLOPE.y1} L360 50 L360 176 Z" fill="#ff8c2a" opacity="${(0.08 + 0.32 * Math.sin(Math.PI * f)).toFixed(2)}" data-part="slope"/>`);
    parts.push(`<line x1="${sunX.toFixed(1)}" y1="${sunY.toFixed(1)}" x2="${(SLOPE.x0 + SLOPE.x1) / 2}" y2="${(SLOPE.y0 + SLOPE.y1) / 2}" stroke="#f2a900" stroke-width="2" stroke-dasharray="4 4"/>`);
  }
  parts.push(grid(step >= 5 ? fire : null, grass));
  if (step >= 2) {
    // Upslope valley wind: arrows parallel to the slope, length proportional to the real gust.
    const len = clamp(12 + d.gust * 1.6, 14, 90);
    const ang = Math.atan2(SLOPE.y1 - SLOPE.y0, SLOPE.x1 - SLOPE.x0);
    for (const k of [0.15, 0.45]) {
      const x = SLOPE.x0 - 40 + (SLOPE.x1 - SLOPE.x0) * k;
      const y = SLOPE.y0 - 26 + (SLOPE.y1 - SLOPE.y0) * k;
      const x2 = x + Math.cos(ang) * len, y2 = y + Math.sin(ang) * len;
      parts.push(`<g data-part="wind"><line x1="${x.toFixed(1)}" y1="${y.toFixed(1)}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}" stroke="#1d3f8f" stroke-width="3.5" stroke-linecap="round"/><circle cx="${x2.toFixed(1)}" cy="${y2.toFixed(1)}" r="4" fill="#1d3f8f"/></g>`);
    }
    parts.push(`<text x="8" y="16" font-size="11" font-weight="700" fill="#1d3f8f" data-part="wind">${t.gust} ${d.gust} km/h</text>`);
  }
  if (step >= 3) {
    // Fading droplets: opacity follows the real relative humidity.
    const op = clamp(d.rh / 100, 0.08, 1).toFixed(2);
    for (const [x, y] of [[70, 100], [95, 120], [120, 95], [250, 110]]) parts.push(`<path d="M${x} ${y} c4 6 6 9 6 12 a6 6 0 0 1 -12 0 c0 -3 2 -6 6 -12z" fill="#2a6fb0" opacity="${op}"/>`);
    parts.push(`<text x="8" y="30" font-size="11" font-weight="700" fill="#2a6fb0">${t.rh} ${d.rh} %</text>`);
  }
  if (step >= 4) parts.push(`<text x="8" y="44" font-size="11" font-weight="700" fill="#7a5a10" data-part="grass">${t.emc} ${dec(d.emc, 1, lang)} %</text>`);
  if (step >= 5) parts.push(`<text x="352" y="214" font-size="9" text-anchor="end" fill="#3b2a20">${t.illus} · ${esc(slopeDeg.toFixed(0))}°</text>`);
  parts.push(`<text x="352" y="14" font-size="11" font-weight="700" text-anchor="end" fill="#1d1712">${String(d.hour).padStart(2, '0')}:00</text>`);
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 360 220" width="360" height="220" font-family="DejaVu Sans, Arial, sans-serif">${parts.join('')}</svg>`;
}

/** "06:00: N de 70 cuadros · 14:00: M de 70 cuadros (ilustrativo)" — used by the web, the PNG and the Telegram caption. */
export function countsLine(cmp, lang = 'es') {
  const es = lang !== 'en';
  const one = (s) => `${String(s.hour).padStart(2, '0')}:00: ${s.burned} ${es ? 'de' : 'of'} ${cmp.total} ${es ? 'cuadros' : 'cells'}`;
  return `${one(cmp.a)} · ${one(cmp.b)} (${es ? 'ilustrativo' : 'illustrative'})`;
}

/** Side-by-side "06:00 vs 14:00" (or any two hours) for the web compare view and the Telegram PNG. */
export function compareSvg(cmp, { lang = 'es', community = '', date = '' } = {}) {
  const es = lang !== 'en';
  const panel = (side, dx) => {
    const grass = grassColor(side.emc);
    return `<g transform="translate(${dx} 40)"><rect width="350" height="230" rx="10" fill="#f7efe1" stroke="#cdbfa9"/>`
      + `<path d="M${SLOPE.x0 - 180} ${SLOPE.y0} L${SLOPE.x1 - 180} ${SLOPE.y1} L${SLOPE.x1 - 180} ${SLOPE.y0} Z" fill="#9b8a66"/>`
      + `<g transform="translate(-180 0)">${grid(side.frame, grass, 0, 0, false)}</g>`
      + `<text x="16" y="26" font-size="20" font-weight="700" fill="#1d1712">${String(side.hour).padStart(2, '0')}:00</text>`
      + `<text x="16" y="200" font-size="13" fill="#1d1712">${es ? 'ráfaga' : 'gust'} ${side.gust} km/h · ${es ? 'humedad' : 'humidity'} ${side.rh} %</text>`
      + `<text x="16" y="218" font-size="13" fill="#1d1712">${es ? 'pasto seco' : 'dry grass'} ${dec(side.emc, 1, lang)} % · ${es ? 'quemado' : 'burned'} ${side.burned}/${cmp.total}</text></g>`;
  };
  const head = `${esc(community)} ${esc(date)} · ${countsLine(cmp, lang)}`;
  const foot = es
    ? 'Ilustración con datos reales de hoy (Open-Meteo). Modelo ILUSTRATIVO, no una simulación de incendio. No es un permiso.'
    : 'Illustration with today’s real data (Open-Meteo). ILLUSTRATIVE model, not a fire simulation. Not a permit.';
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 730 300" width="730" height="300" font-family="DejaVu Sans, Arial, sans-serif"><rect width="730" height="300" fill="#fffaf0"/><text x="12" y="26" font-size="17" font-weight="700" fill="#8f1f14">${head}</text>${panel(cmp.a, 10)}${panel(cmp.b, 370)}<text x="12" y="292" font-size="11" fill="#3b2a20">${foot}</text></svg>`;
}

/** One-sentence explanations for the tap bubbles (pre-written, no LLM). */
export const BUBBLES = {
  es: {
    grass: 'El pasto seco tiene poca agua: prende con una chispa y pasa el fuego a la planta de al lado.',
    wind: 'En la tarde el aire caliente sube por la ladera: este viento empuja el fuego cuesta arriba.',
    slope: 'En una ladera las llamas calientan el pasto de más arriba antes de tocarlo; por eso el fuego sube más rápido.',
  },
  en: {
    grass: 'Dry grass holds little water: a spark lights it and it passes the fire to the next plant.',
    wind: 'In the afternoon warm air rises up the slope: this wind pushes fire uphill.',
    slope: 'On a slope the flames heat the grass above before they touch it; that is why fire climbs faster.',
  },
};
