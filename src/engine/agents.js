import { fmtDateTime, timeLabel } from './time.js';
// Rule-based "agents" pipeline: Forecaster, Verifier, Critic, Communicator. No LLM.
import { fetchHourly } from './weather.js';
import { dailySummary } from './risk.js';
import { dryDaysText } from './messages.js';
import { CONFIDENCE } from './confidence.js';
import { km } from './geo.js';

const pad = (h) => `${String(h).padStart(2, '0')}:00`;
const windowText = (w) => `${pad(w.start)}–${pad(w.end)}`;

// Verifier: summarises crossCheck() results near the community (default 15 km).
function verifierSteps(community, ctx, es) {
  const checks = ctx?.checks;
  if (!checks) return [{ agent: 'Verifier', status: 'info', text: es ? 'Este ciclo no recibió datos satelitales.' : 'No satellite data passed to this cycle.' }];
  const radius = ctx.radiusKm ?? 15;
  const near = checks.filter((c) => km(c.hotspot, community) <= radius);
  const src = ctx.sourceLabel ? ` (${ctx.sourceLabel})` : '';
  if (!near.length) {
    return [{
      agent: 'Verifier', status: 'ok',
      text: es
        ? `0 puntos de calor satelitales a menos de ${radius} km de ${community.name}${src}; ${checks.length} en toda la zona.`
        : `0 satellite hotspots within ${radius} km of ${community.name}${src}; ${checks.length} in the whole area.`,
    }];
  }
  const declared = near.filter((c) => c.declared).length;
  const undeclared = near.length - declared;
  // Corroborated among the undeclared ones (the ones the Willaq is asked to check).
  const corroborated = near.filter((c) => !c.declared && c.level === CONFIDENCE.CORROBORATED_BY_SECOND_SOURCE).length;
  const steps = [
    {
      agent: 'Verifier', status: 'info',
      text: es
        ? `${near.length} punto(s) de calor satelitales a menos de ${radius} km de ${community.name}${src}: ${declared} coinciden con aviso comunitario DEMO, ${undeclared} sin declarar.`
        : `${near.length} satellite hotspot(s) within ${radius} km of ${community.name}${src}: ${declared} match a community notice (DEMO), ${undeclared} undeclared.`,
    },
  ];
  if (undeclared) {
    steps.push({
      agent: 'Verifier', status: 'warn',
      text: es
        ? `${undeclared} punto(s) sin declarar${corroborated ? `, ${corroborated} respaldado(s) por una segunda detección` : ''}: pida al Willaq que revise en el lugar. Un punto de calor no es un incendio confirmado y no culpa a nadie.`
        : `${undeclared} undeclared hotspot(s)${corroborated ? `, ${corroborated} corroborated by a second detection` : ''}: ask the Willaq to check locally. A hotspot is not a confirmed fire and implies no blame.`,
    });
  }
  return steps;
}

/** Build a runCycle bound to a weather source (real Open-Meteo by default; tests can inject one). */
export function createRunCycle(getWeather = fetchHourly) {
  // runCycle(community, ctx?) — ctx = { checks: crossCheck(...) results, sourceLabel, radiusKm, lang: 'en' | 'es' } (optional).
  return async function runCycle(community, ctx) {
    const es = ctx?.lang === 'es';
    const lang = es ? 'es' : 'en';
    const weather = await getWeather(community.lat, community.lon);
    const summary = dailySummary(community, weather);
    const peak = summary.peak;
    const windows = summary.windows.map(windowText).join(', ');
    return [
      {
        agent: 'Forecaster', status: 'info',
        text: es
          ? `${weather.hours.length} registros por hora para ${community.name} (${weather.source}, consultado ${fmtDateTime(weather.fetchedAt)} ${timeLabel(lang)}).`
          : `Fetched ${weather.hours.length} hourly records for ${community.name} (${weather.source}, fetched ${fmtDateTime(weather.fetchedAt)} ${timeLabel(lang)}).`,
      },
      {
        agent: 'Forecaster', status: 'info',
        text: es
          ? `${dryDaysText(summary, lang)} días desde la última lluvia ≥ 1 mm. Indicador máximo ${peak?.score ?? 'sin dato'}/100 a las ${peak ? pad(peak.hour) : 'sin dato'}.`
          : `${dryDaysText(summary)} days since last rain ≥ 1 mm. Peak indicator ${peak?.score ?? 'n/a'}/100 at ${peak ? pad(peak.hour) : 'n/a'}.`,
      },
      ...verifierSteps(community, ctx, es),
      summary.missing.length
        ? {
            agent: 'Critic', status: 'warn',
            text: es
              ? `Datos incompletos: ${summary.missing.join('; ')}. Esas horas no entran en las horas de menor riesgo.`
              : `Incomplete data: ${summary.missing.join('; ')}. Those hours are excluded from lower-risk windows.`,
          }
        : { agent: 'Critic', status: 'ok', text: es ? 'Hoy no falta ninguna variable.' : 'No missing variables today.' },
      ...(summary.dryDaysAtLeast
        ? [{
            agent: 'Critic', status: 'warn',
            text: es
              ? `No hubo lluvia ≥ 1 mm en los ${summary.dryDays} días consultados: la sequía real puede ser más larga.`
              : `No rain ≥ 1 mm in the ${summary.dryDays} days of data fetched: the real dry spell may be longer.`,
          }]
        : []),
      {
        agent: 'Critic', status: 'warn',
        text: es ? 'Los pesos son supuestos sin validar; el indicador es experimental.' : 'Weights are unvalidated assumptions; treat the indicator as experimental.',
      },
      {
        agent: 'Communicator', status: 'ok',
        // Hours to avoid any fire use first; lowest-spread hours only as information, never as authorization.
        text: summary.postpone || !summary.windows.length
          ? es ? 'Mensaje: evitar todo uso de fuego hoy. Guion de radio y SMS listos.' : 'Message: avoid any fire use today. Radio script and SMS ready.'
          : es
            ? `Mensaje: evitar todo uso de fuego ${avoidText(summary)}; menor propagación ${windows} (información, no autorización). Guion de radio y SMS listos.`
            : `Message: avoid any fire use ${avoidText(summary)}; lowest spread ${windows} (information, not authorization). Radio script and SMS ready.`,
      },
    ];
  };
}

// Daytime hours (06:00–18:00) outside every lowest-spread window, e.g. "10:00–18:00".
function avoidText(summary) {
  const pad = (h) => `${String(h).padStart(2, '0')}:00`;
  const inWindow = (hr) => summary.windows.some((w) => hr >= w.start && hr < w.end);
  const out = [];
  for (let hr = 6; hr < 18; hr++) {
    if (inWindow(hr)) continue;
    const last = out[out.length - 1];
    if (last && last.end === hr) last.end = hr + 1;
    else out.push({ start: hr, end: hr + 1 });
  }
  return out.map((r) => `${pad(r.start)}–${pad(r.end)}`).join(', ');
}

export const runCycle = createRunCycle(fetchHourly);
