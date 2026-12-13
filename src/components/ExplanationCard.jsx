import { fmtDateTime } from '../engine/time.js';
import { preventionCard } from '../lib/prevention.js';
import { useLang } from '../i18n/index.jsx';
import Badge from './Badge.jsx';
import SourceBadge from './SourceBadge.jsx';
import LegalNote from './LegalNote.jsx';

export default function ExplanationCard({ summary }) {
  const { t, lang } = useLang();
  const card = preventionCard(summary, lang);
  return (
    <section className="panel col-12" aria-labelledby="card-h">
      <h2 id="card-h">
        {summary.replay
          ? t('card.titleReplay', { name: summary.community.name, date: summary.date })
          : t(summary.dayOffset === 1 ? 'card.titleTomorrow' : 'card.titleToday', { name: summary.community.name })} <Badge type="experimental" />
        <SourceBadge summary={summary} />
      </h2>
      <p className="status postpone" role="status">
        {card.status}
      </p>
      <p className="status-secondary">
        <b>{card.ifFire}:</b> {card.lowest}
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
        <h3>{t('card.why')}</h3>
        <p>{card.why}</p>
      </div>
      <div className="card-section">
        <h3>{t('card.uncertainty')}</h3>
        <p>{card.uncertainty}</p>
      </div>
      <div className="card-section">
        <h3>{t('card.advice')}</h3>
        <ol>
          {card.advice.map((a) => <li key={a}>{a}</li>)}
        </ol>
      </div>
      <p className="meta" style={{ marginTop: 12 }}>
        {t('card.source', { source: card.source, at: fmtDateTime(card.fetchedAt), tz: t('time') })}
        <br />
        <strong>{card.disclaimer}</strong>
      </p>
    </section>
  );
}
