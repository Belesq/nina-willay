import { fetchHourly } from './weather.js';
import { dailySummary } from './risk.js';
export async function runCycle(community) {
  const weather=await fetchHourly(community.lat,community.lon), summary=dailySummary(community,weather);
  const pad=h=>`${String(h).padStart(2,'0')}:00`;
  return [
    {agent:'Forecaster',status:'info',text:`Fetched ${weather.hours.length} hourly records for ${community.name} (${weather.source}).`},
    {agent:'Forecaster',status:'info',text:`${summary.dryDays} days since last rain ≥ 1 mm. Peak indicator ${summary.peak?.score??'n/a'}/100 at ${summary.peak?pad(summary.peak.hour):'n/a'}.`},
    {agent:'Verifier',status:'info',text:'No satellite hotspots checked in this cycle (FIRMS replay is not connected).'},
    summary.missing.length?{agent:'Critic',status:'warn',text:`Incomplete data: ${summary.missing.join('; ')}. Those hours are excluded from lower-risk windows.`}:{agent:'Critic',status:'ok',text:'No missing variables today.'},
    {agent:'Critic',status:'warn',text:'Weights are unvalidated assumptions; treat the indicator as experimental.'},
    {agent:'Communicator',status:'ok',text:summary.postpone?'Message: postpone burning today. Radio script and SMS ready.':`Message: lower relative risk ${summary.windows.map(w=>`${pad(w.start)}–${pad(w.end)}`).join(', ')}. Radio script and SMS ready.`},
  ];
}
