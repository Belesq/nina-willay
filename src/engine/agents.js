import { fmtDateTime, TIME_LABEL } from './time.js';
// Rule-based "agents" pipeline: Forecaster, Verifier, Critic, Communicator. No LLM.
import { fetchHourly } from './weather.js';
import { dailySummary } from './risk.js';
import { dryDaysText } from './messages.js';
import { CONFIDENCE } from './confidence.js';
import { km } from './geo.js';

const pad = (h) => `${String(h).padStart(2, '0')}:00`;
const windowText = (w) => `${pad(w.start)}–${pad(w.end)}`;

// Verifier: summarises crossCheck() results near the community (default 15 km).
function verifierSteps(community, ctx) {
  const checks = ctx?.checks;
  if (!checks) return [{ agent: 'Verifier', status: 'info', text: 'No satellite data passed to this cycle.' }];
  const radius = ctx.radiusKm ?? 15;
  const near = checks.filter((c) => km(c.hotspot, community) <= radius);
  const src = ctx.sourceLabel ? ` (${ctx.sourceLabel})` : '';
  if (!near.length) {
    return [{ agent: 'Verifier', status: 'ok', text: `0 satellite hotspots within ${radius} km of ${community.name}${src}; ${checks.length} in the whole area.` }];
  }
  const declared = near.filter((c) => c.declared).length;
  const undeclared = near.length - declared;
  // Corroborated among the undeclared ones (the ones the Willaq is asked to check).
  const corroborated = near.filter((c) => !c.declared && c.level === CONFIDENCE.CORROBORATED_BY_SECOND_SOURCE).length;
  const steps = [
    { agent: 'Verifier', status: 'info', text: `${near.length} satellite hotspot(s) within ${radius} km of ${community.name}${src}: ${declared} planned (declared), ${undeclared} undeclared.` },
  ];
  if (undeclared) {
    steps.push({ agent: 'Verifier', status: 'warn', text: `${undeclared} undeclared hotspot(s)${corroborated ? `, ${corroborated} corroborated by a second detection` : ''}: ask the Willaq to check locally. A hotspot is not a confirmed fire and implies no blame.` });
  }
  return steps;
}

/** Build a runCycle bound to a weather source (real Open-Meteo by default; tests can inject one). */
export function createRunCycle(getWeather = fetchHourly) {
  // runCycle(community, ctx?) — ctx = { checks: crossCheck(...) results, sourceLabel, radiusKm } (optional).
  return async function runCycle(community, ctx) {
    const weather = await getWeather(community.lat, community.lon);
    const summary = dailySummary(community, weather);
    return [
      { agent: 'Forecaster', status: 'info', text: `Fetched ${weather.hours.length} hourly records for ${community.name} (${weather.source}, fetched ${fmtDateTime(weather.fetchedAt)} ${TIME_LABEL}).` },
      { agent: 'Forecaster', status: 'info', text: `${dryDaysText(summary)} days since last rain ≥ 1 mm. Peak indicator ${summary.peak?.score ?? 'n/a'}/100 at ${summary.peak ? pad(summary.peak.hour) : 'n/a'}.` },
      ...verifierSteps(community, ctx),
      summary.missing.length
        ? { agent: 'Critic', status: 'warn', text: `Incomplete data: ${summary.missing.join('; ')}. Those hours are excluded from lower-risk windows.` }
        : { agent: 'Critic', status: 'ok', text: 'No missing variables today.' },
      ...(summary.dryDaysAtLeast
        ? [{ agent: 'Critic', status: 'warn', text: `No rain ≥ 1 mm in the ${summary.dryDays} days of data fetched: the real dry spell may be longer.` }]
        : []),
      { agent: 'Critic', status: 'warn', text: 'Weights are unvalidated assumptions; treat the indicator as experimental.' },
      { agent: 'Communicator', status: 'ok', text: summary.postpone ? 'Message: postpone burning today. Radio script and SMS ready.' : `Message: lower relative risk ${summary.windows.map(windowText).join(', ')}. Radio script and SMS ready.` },
    ];
  };
}

export const runCycle = createRunCycle(fetchHourly);
