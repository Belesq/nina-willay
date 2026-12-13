import { fmtDateTime, TIME_LABEL } from '../engine/time.js';
import { buildCard } from '../engine/index.js';
import Badge from './Badge.jsx';
import SourceBadge from './SourceBadge.jsx';
import LegalNote from './LegalNote.jsx';

export default function ExplanationCard({ summary }) {
  const card = buildCard(summary);
  return (
    <section className="panel col-12" aria-labelledby="card-h">
      <h2 id="card-h">
        {summary.dayOffset === 1 ? "Tomorrow's" : "Today's"} card — {summary.community.name} <Badge type="experimental" />
        <SourceBadge summary={summary} />
      </h2>
      <p className={`status ${summary.postpone ? 'postpone' : 'window'}`} role="status">
        {card.status}
      </p>
      <LegalNote />
      <dl className="kv">
        {card.variables.map((v) => (
          <div key={v.label}>
            <dt>{v.label}</dt>
            <dd>{v.value}</dd>
          </div>
        ))}
      </dl>
      <div className="card-section">
        <h3>Why</h3>
        <p>{card.why}</p>
      </div>
      <div className="card-section">
        <h3>Uncertainty</h3>
        <p>{card.uncertainty}</p>
      </div>
      <div className="card-section">
        <h3>Preventive advice</h3>
        <ol>
          {card.advice.map((a) => <li key={a}>{a}</li>)}
        </ol>
      </div>
      <p className="meta" style={{ marginTop: 12 }}>
        Source: {card.source} · {fmtDateTime(card.fetchedAt)} · all hours in {TIME_LABEL}
        <br />
        <strong>{card.disclaimer}</strong>
      </p>
    </section>
  );
}
