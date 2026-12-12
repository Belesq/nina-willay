import { useState } from 'react';
import Badge from './Badge.jsx';
import { appendLog } from '../lib/auditLog.js';

// Slot for the P2 engine function applyCommunityObservations (src/engine/sensor.js).
// Rendered by Dashboard only if the engine exports it.
// Expected contract (flexible):
//   applyCommunityObservations(summary, answers) -> {
//     summary?   (adjusted dailySummary),  delta? / adjustment? (number, indicator points),
//     explanation? (string | string[])
//   }
//   answers = { [question.id]: 'yes' | 'no' | 'unknown' }
// Questions come from the engine's COMMUNITY_QUESTIONS if exported, else these defaults.
export const DEFAULT_QUESTIONS = [
  { id: 'dryVegetation', text: 'Is the grass or stubble dry and crunchy underfoot?' },
  { id: 'strongerWind', text: 'Is the wind on the slopes stronger than the forecast says?' },
  { id: 'recentRain', text: 'Has it rained, or was there heavy dew, since yesterday?' },
];
const OPTIONS = [
  { id: 'yes', label: 'Yes' },
  { id: 'no', label: 'No' },
  { id: 'unknown', label: "Don't know" },
];
const pad = (h) => `${String(h).padStart(2, '0')}:00`;

export default function ObservationsPanel({ summary, apply, questions = DEFAULT_QUESTIONS }) {
  const [answers, setAnswers] = useState(() => Object.fromEntries(questions.map((q) => [q.id, 'unknown'])));
  const [result, setResult] = useState(null);
  const [error, setError] = useState(null);

  function run(e) {
    e.preventDefault();
    try {
      const r = apply(summary, answers);
      setResult(r ?? {});
      setError(null);
      appendLog({ type: 'observations_applied', community: summary.community.name, text: `Community observations applied (${Object.entries(answers).map(([k, v]) => `${k}: ${v}`).join(', ')})` });
    } catch (err) {
      setResult(null);
      setError(err.message || 'The engine could not apply the observations');
    }
  }

  const adjusted = result?.summary;
  const delta = result?.delta ?? result?.adjustment;
  const explanation = [result?.explanation ?? result?.reasons ?? []].flat().filter(Boolean);

  return (
    <section className="panel col-6" aria-labelledby="obs-h">
      <h2 id="obs-h">
        Community as a sensor <Badge type="experimental" /> <Badge type="demo">Demo answers</Badge>
      </h2>
      <p className="sub">
        People on the ground see things a weather grid cannot. Three quick answers adjust the indicator, and every change is
        explained.
      </p>
      <form onSubmit={run} className="obs-form">
        {questions.map((q) => (
          <fieldset key={q.id}>
            <legend>{q.text}</legend>
            {OPTIONS.map((o) => (
              <label key={o.id}>
                <input type="radio" name={q.id} value={o.id} checked={answers[q.id] === o.id} onChange={() => setAnswers({ ...answers, [q.id]: o.id })} /> {o.label}
              </label>
            ))}
          </fieldset>
        ))}
        <button type="submit" className="btn">Apply observations</button>
      </form>
      {error && <p className="error" role="alert">{error}</p>}
      {result && (
        <div className="obs-result" aria-live="polite">
          {typeof delta === 'number' && (
            <p>
              Indicator adjustment: <strong>{delta > 0 ? '+' : ''}{delta}</strong> points.
            </p>
          )}
          {adjusted?.peak && summary.peak && (
            <p>
              Peak: {summary.peak.score} → <strong>{adjusted.peak.score}</strong>/100 at {pad(adjusted.peak.hour)}.
            </p>
          )}
          {adjusted?.windows && (
            <p>
              Lower relative risk hours after adjustment:{' '}
              <strong>{adjusted.windows.length ? adjusted.windows.map((w) => `${pad(w.start)}–${pad(w.end)}`).join(', ') : 'none, postpone burning'}</strong>.
            </p>
          )}
          {explanation.length > 0 && <ul>{explanation.map((t) => <li key={t}>{t}</li>)}</ul>}
          <p className="meta">The adjustment rules are experimental assumptions, like the indicator weights.</p>
        </div>
      )}
    </section>
  );
}
