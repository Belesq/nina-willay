import { TIME_LABEL } from '../engine/time.js';
import { useState } from 'react';
import Badge from './Badge.jsx';
import { appendLog } from '../lib/auditLog.js';
import { dryDaysText } from '../engine/index.js';

// Community as a sensor: three simple questions passed to the engine's
// applyCommunityObservations(summary, { smokeDirection, observedDryDays, grassCrackles }).
// The engine returns { summary (adjusted, with .original), delta, explanation[], label }.
const DIRECTIONS = [
  ['', "Don't know / no smoke"],
  ['north', 'North'], ['northeast', 'Northeast'], ['east', 'East'], ['southeast', 'Southeast'],
  ['south', 'South'], ['southwest', 'Southwest'], ['west', 'West'], ['northwest', 'Northwest'],
  ['up the valley', 'Up the valley'], ['down the valley', 'Down the valley'],
];
const pad = (h) => `${String(h).padStart(2, '0')}:00`;
const windowsText = (s) => (s.windows.length ? s.windows.map((w) => `${pad(w.start)}–${pad(w.end)}`).join(', ') : 'none: postpone burning');
const peakText = (s) => (s.peak ? `${s.peak.score}/100 (${s.peak.level}) at ${pad(s.peak.hour)}` : 'n/a');

export default function ObservationsPanel({ summary, apply, label = 'community-adjusted, experimental', onResult }) {
  const [smoke, setSmoke] = useState('');
  const [days, setDays] = useState('');
  const [crackles, setCrackles] = useState('unknown');
  const [result, setResult] = useState(null);
  const [error, setError] = useState(null);

  function run(e) {
    e.preventDefault();
    const obs = {};
    if (smoke) obs.smokeDirection = smoke;
    if (days !== '') obs.observedDryDays = Number(days);
    if (crackles !== 'unknown') obs.grassCrackles = crackles === 'yes';
    try {
      const r = apply(summary, obs);
      setResult(r);
      onResult?.(r);
      setError(null);
      appendLog({
        type: 'observations_applied',
        community: summary.community.name,
        text: `Community observations (${label}): smoke ${smoke || 'unknown'}, dry days ${days === '' ? 'not given' : days}, grass crackles ${crackles}`,
      });
    } catch (err) {
      setResult(null);
      onResult?.(null);
      setError(err.message || 'The engine could not apply the observations');
    }
  }

  const adj = result?.summary;
  const rows = adj
    ? [
        ['Days since rain', dryDaysText(summary), dryDaysText(adj)],
        ['Peak indicator', peakText(summary), peakText(adj)],
        ['Lower relative risk hours', windowsText(summary), windowsText(adj)],
      ]
    : [];

  return (
    <section className="panel col-6" aria-labelledby="obs-h">
      <h2 id="obs-h">
        Community as a sensor <Badge type="experimental">{label}</Badge>
      </h2>
      <p className="sub">
        People on the ground see things a weather grid cannot. Three quick answers; the original values stay visible next to
        the adjusted ones, and every change is explained. Hours are {TIME_LABEL}.
      </p>
      <form onSubmit={run} className="obs-form">
        <label className="obs-q">
          <span>1. Which way is smoke from cooking fires moving?</span>
          <select value={smoke} onChange={(e) => setSmoke(e.target.value)}>
            {DIRECTIONS.map(([v, l]) => <option key={l} value={v}>{l}</option>)}
          </select>
        </label>
        <label className="obs-q">
          <span>2. How many days without rain have you seen? (leave empty if unsure)</span>
          <input type="number" min="0" max="120" step="1" inputMode="numeric" value={days} onChange={(e) => setDays(e.target.value)} placeholder={`Forecast data: ${dryDaysText(summary)}`} />
        </label>
        <fieldset>
          <legend>3. Does the grass crackle when you step on it?</legend>
          {[['yes', 'Yes'], ['no', 'No'], ['unknown', "Don't know"]].map(([v, l]) => (
            <label key={v}>
              <input type="radio" name="crackles" value={v} checked={crackles === v} onChange={() => setCrackles(v)} /> {l}
            </label>
          ))}
        </fieldset>
        <button type="submit" className="btn">Apply observations</button>
      </form>
      {error && <p className="error" role="alert">{error}</p>}
      {adj && (
        <div className="obs-result" aria-live="polite">
          <table className="obs-compare">
            <thead>
              <tr><th></th><th>Forecast only</th><th>Community-adjusted</th></tr>
            </thead>
            <tbody>
              {rows.map(([k, a, b]) => (
                <tr key={k} className={a !== b ? 'changed' : ''}><th scope="row">{k}</th><td>{a}</td><td>{b}</td></tr>
              ))}
            </tbody>
          </table>
          {typeof result.delta === 'number' && (
            <p>Peak change: <strong>{result.delta > 0 ? '+' : ''}{result.delta}</strong> points.</p>
          )}
          <ul>{[result.explanation ?? []].flat().map((t) => <li key={t}>{t}</li>)}</ul>
        </div>
      )}
    </section>
  );
}
