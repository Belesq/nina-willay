import { useEffect, useMemo, useState } from 'react';
import Badge from './Badge.jsx';
import { appendLog } from '../lib/auditLog.js';
import { dryDaysText, levelName } from '../engine/index.js';
import { rich, useLang } from '../i18n/index.jsx';

// Community as a sensor: three simple questions passed to the engine's
// applyCommunityObservations(summary, { smokeDirection, observedDryDays, grassCrackles }, { lang }).
// The engine returns { summary (adjusted, with .original), delta, explanation[], label }.

// value = what the engine receives (English); the label is translated.
const DIRECTIONS = [
  ['', 'none'],
  ['north', 'north'], ['northeast', 'northeast'], ['east', 'east'], ['southeast', 'southeast'],
  ['south', 'south'], ['southwest', 'southwest'], ['west', 'west'], ['northwest', 'northwest'],
  ['up the valley', 'up'], ['down the valley', 'down'],
];

const pad = (h) => `${String(h).padStart(2, '0')}:00`;

export default function ObservationsPanel({ summary, apply, onResult }) {
  const { t, lang } = useLang();
  const [smoke, setSmoke] = useState('');
  const [days, setDays] = useState('');
  const [crackles, setCrackles] = useState('unknown');
  const [applied, setApplied] = useState(null); // the answers last applied
  const [error, setError] = useState(null);

  const dirLabel = (v) => t(`obs.dir.${DIRECTIONS.find(([d]) => d === v)?.[1] ?? 'none'}`);
  const windowsText = (s) => (s.windows.length ? s.windows.map((w) => `${pad(w.start)}–${pad(w.end)}`).join(', ') : t('obs.noneWindows'));
  const peakText = (s) => (s.peak ? t('obs.peak', { score: s.peak.score, level: levelName(s.peak.level, lang), hour: pad(s.peak.hour) }) : t('na'));

  // Recomputed when the language changes, so the explanation never stays in the old language.
  const result = useMemo(() => {
    if (!applied) return null;
    const obs = {};
    if (applied.smoke) obs.smokeDirection = lang === 'es' ? dirLabel(applied.smoke).toLowerCase() : applied.smoke;
    if (applied.days !== '') obs.observedDryDays = Number(applied.days);
    if (applied.crackles !== 'unknown') obs.grassCrackles = applied.crackles === 'yes';
    try {
      return apply(summary, obs, { lang });
    } catch (err) {
      return { error: err.message || t('obs.failed') };
    }
  }, [applied, lang, summary, apply]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    setError(result?.error ?? null);
    onResult?.(result && !result.error ? result : null);
  }, [result]); // eslint-disable-line react-hooks/exhaustive-deps

  function run(e) {
    e.preventDefault();
    setApplied({ smoke, days, crackles });
    const crackText = { yes: t('obs.yes'), no: t('obs.no'), unknown: t('obs.unknown') }[crackles];
    appendLog({
      type: 'observations_applied',
      community: summary.community.name,
      text: t('obs.log', {
        label: t('obs.label'),
        smoke: smoke ? dirLabel(smoke).toLowerCase() : t('obs.unknown'),
        days: days === '' ? t('obs.notGiven') : days,
        crackles: crackText.toLowerCase(),
      }),
    });
  }

  const adj = result && !result.error ? result.summary : null;
  const rows = adj
    ? [
        [t('obs.rowDry'), dryDaysText(summary, lang), dryDaysText(adj, lang)],
        [t('obs.rowPeak'), peakText(summary), peakText(adj)],
        [t('obs.rowWindows'), windowsText(summary), windowsText(adj)],
      ]
    : [];

  return (
    <section className="panel col-6" aria-labelledby="obs-h">
      <h2 id="obs-h">
        {t('obs.title')} <Badge type="experimental">{t('obs.label')}</Badge>
      </h2>
      <p className="sub">{t('obs.sub', { tz: t('time') })}</p>
      <form onSubmit={run} className="obs-form">
        <label className="obs-q">
          <span>{t('obs.q1')}</span>
          <select value={smoke} onChange={(e) => setSmoke(e.target.value)}>
            {DIRECTIONS.map(([v, k]) => <option key={k} value={v}>{t(`obs.dir.${k}`)}</option>)}
          </select>
        </label>
        <label className="obs-q">
          <span>{t('obs.q2')}</span>
          <input type="number" min="0" max="120" step="1" inputMode="numeric" value={days} onChange={(e) => setDays(e.target.value)} placeholder={t('obs.placeholder', { n: dryDaysText(summary, lang) })} />
        </label>
        <fieldset>
          <legend>{t('obs.q3')}</legend>
          {[['yes', t('obs.yes')], ['no', t('obs.no')], ['unknown', t('obs.dontKnow')]].map(([v, l]) => (
            <label key={v}>
              <input type="radio" name="crackles" value={v} checked={crackles === v} onChange={() => setCrackles(v)} /> {l}
            </label>
          ))}
        </fieldset>
        <button type="submit" className="btn">{t('obs.apply')}</button>
      </form>
      {error && <p className="error" role="alert">{error}</p>}
      {adj && (
        <div className="obs-result" aria-live="polite">
          <table className="obs-compare">
            <thead>
              <tr><th></th><th>{t('obs.forecastOnly')}</th><th>{t('obs.adjusted')}</th></tr>
            </thead>
            <tbody>
              {rows.map(([k, a, b]) => (
                <tr key={k} className={a !== b ? 'changed' : ''}><th scope="row">{k}</th><td>{a}</td><td>{b}</td></tr>
              ))}
            </tbody>
          </table>
          {typeof result.delta === 'number' && (
            <p>{rich(t('obs.change', { d: `${result.delta > 0 ? '+' : ''}${result.delta}` }))}</p>
          )}
          <ul>{[result.explanation ?? []].flat().map((x) => <li key={x}>{x}</li>)}</ul>
        </div>
      )}
    </section>
  );
}
