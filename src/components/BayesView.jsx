import { dec } from '../lib/num.js';
import { fmtDateTime } from '../engine/time.js';
import { rich, useLang } from '../i18n/index.jsx';
import { useState } from 'react';
import { posterior } from '../engine/index.js';
import { levelOf, reasonsFor } from './HotspotLayer.jsx';
import Badge from './Badge.jsx';

// Illustrative defaults from AGENTS.md (not calibrated).
const DEFAULTS = {
  undeclared: { prior: 0.6, pE1: 0.9, pE0: 0.15 },
  declared: { prior: 0.6, pE1: 0.1, pE0: 0.85 },
};
const f2 = (x) => dec(x, 2);

function Slider({ id, label, help, value, onChange }) {
  return (
    <label className="bayes-slider" htmlFor={id}>
      <span><strong>{label}</strong> = {f2(value)}</span>
      <input id={id} type="range" min="0.01" max="0.99" step="0.01" value={value} onChange={(e) => onChange(+e.target.value)} />
      <span className="meta">{help}</span>
    </label>
  );
}

function Reasoning({ check }) {
  const { t, lang } = useLang();
  const key = check.declared ? 'declared' : 'undeclared';
  const matchSource = check.declared
    ? t(check.declaration?.telegram ? 'bayes.telegramMatch' : 'bayes.demoMatch')
    : t('bayes.noMatch');
  const [v, setV] = useState(DEFAULTS[key]);
  const evidence = check.declared ? t('bayes.found') : t('bayes.notFound');
  const num = v.pE1 * v.prior;
  const den = num + v.pE0 * (1 - v.prior);
  const post = posterior(v.prior, v.pE1, v.pE0);
  const lvl = levelOf(check.level);

  return (
    <>
      <p>
        {t('bayes.selected')} <strong>{fmtDateTime(check.hotspot.time)}</strong> ({t('time')}) ·{' '}
        {matchSource} · <i className="swatch" style={{ background: lvl.color }} /> {t(`conf.${lvl.id}.label`)}
      </p>
      <ul className="meta">{check.declared && <li>{matchSource}</li>}{reasonsFor(check, t, lang).slice(check.declared ? 1 : 0).map((r) => <li key={r}>{r}</li>)}</ul>
      <p>
        {rich(t('bayes.hyp', { e: evidence }))}
      </p>
      <div className="bayes-grid">
        <Slider id="prior" label="P(H1)" help={t('bayes.priorHelp')} value={v.prior} onChange={(x) => setV({ ...v, prior: x })} />
        <Slider id="pe1" label="P(E|H1)" help={t('bayes.pe1Help', { e: evidence })} value={v.pE1} onChange={(x) => setV({ ...v, pE1: x })} />
        <Slider id="pe0" label="P(E|H0)" help={t('bayes.pe0Help', { e: evidence })} value={v.pE0} onChange={(x) => setV({ ...v, pE0: x })} />
      </div>
      <p className="formula">P(H1|E) = P(E|H1)·P(H1) / [ P(E|H1)·P(H1) + P(E|H0)·(1 − P(H1)) ]</p>
      <ol className="bayes-steps">
        <li>{t('bayes.numerator')}: {f2(v.pE1)} × {f2(v.prior)} = {dec(num, 3)}</li>
        <li>{t('bayes.other')}: {f2(v.pE0)} × {f2(1 - v.prior)} = {dec(v.pE0 * (1 - v.prior), 3)}</li>
        <li>{t('bayes.denominator')}: {dec(num, 3)} + {(v.pE0 * (1 - v.prior)).toFixed(3)} = {dec(den, 3)}</li>
        <li>{t('bayes.posterior')}: {dec(num, 3)} / {den.toFixed(3)} = <strong>{f2(post)}</strong></li>
      </ol>
      <div className="bayes-bar" role="img" aria-label={t('bayes.bar', { p: f2(post) })}>
        <span style={{ width: `${post * 100}%` }} />
      </div>
      <p>
        {rich(t('bayes.result', { p: Math.round(post * 100), prior: Math.round(v.prior * 100) }))}
      </p>
      <button type="button" className="btn-ghost" onClick={() => setV(DEFAULTS[key])}>{t('bayes.reset')}</button>
    </>
  );
}

export default function BayesView({ check }) {
  const { t } = useLang();
  return (
    <section className="panel col-12" aria-labelledby="bayes-h">
      <h2 id="bayes-h">
        {t('bayes.title')} <Badge type="illustrative">{t('bayes.badge')}</Badge>
      </h2>
      <p className="sub">{t('bayes.sub')}</p>
      {check ? <Reasoning key={check.hotspot.id + String(check.declared)} check={check} /> : <p className="empty">{t('bayes.empty')}</p>}
    </section>
  );
}
