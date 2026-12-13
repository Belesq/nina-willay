import { fmtDateTime, TIME_LABEL } from '../engine/time.js';
import { useState } from 'react';
import { posterior } from '../engine/index.js';
import { levelOf } from './HotspotLayer.jsx';
import Badge from './Badge.jsx';

// Illustrative defaults from AGENTS.md (not calibrated).
const DEFAULTS = {
  undeclared: { prior: 0.6, pE1: 0.9, pE0: 0.15 },
  declared: { prior: 0.6, pE1: 0.1, pE0: 0.85 },
};
const f2 = (x) => x.toFixed(2);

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
  const key = check.declared ? 'declared' : 'undeclared';
  const [v, setV] = useState(DEFAULTS[key]);
  const evidence = check.declared ? 'a matching declaration was found' : 'no matching declaration was found';
  const num = v.pE1 * v.prior;
  const den = num + v.pE0 * (1 - v.prior);
  const post = posterior(v.prior, v.pE1, v.pE0);
  const lvl = levelOf(check.level);

  return (
    <>
      <p>
        Selected hotspot: <strong>{fmtDateTime(check.hotspot.time)}</strong> ({TIME_LABEL}) ·{' '}
        {check.declared ? 'planned (declared)' : 'undeclared'} · <i className="swatch" style={{ background: lvl.color }} /> {lvl.label}
      </p>
      <ul className="meta">{check.reasons.map((r) => <li key={r}>{r}</li>)}</ul>
      <p>
        <strong>H1</strong> = uncontrolled fire · <strong>H0</strong> = controlled (planned) burn · <strong>E</strong> = {evidence}.
      </p>
      <div className="bayes-grid">
        <Slider id="prior" label="P(H1)" help="Prior: share of hotspots here that are uncontrolled fires, before looking at declarations." value={v.prior} onChange={(x) => setV({ ...v, prior: x })} />
        <Slider id="pe1" label="P(E|H1)" help={`If it is an uncontrolled fire, how likely is it that ${evidence}?`} value={v.pE1} onChange={(x) => setV({ ...v, pE1: x })} />
        <Slider id="pe0" label="P(E|H0)" help={`If it is a planned burn, how likely is it that ${evidence}?`} value={v.pE0} onChange={(x) => setV({ ...v, pE0: x })} />
      </div>
      <p className="formula">P(H1|E) = P(E|H1)·P(H1) / [ P(E|H1)·P(H1) + P(E|H0)·(1 − P(H1)) ]</p>
      <ol className="bayes-steps">
        <li>Numerator: {f2(v.pE1)} × {f2(v.prior)} = {num.toFixed(3)}</li>
        <li>Other branch: {f2(v.pE0)} × {f2(1 - v.prior)} = {(v.pE0 * (1 - v.prior)).toFixed(3)}</li>
        <li>Denominator: {num.toFixed(3)} + {(v.pE0 * (1 - v.prior)).toFixed(3)} = {den.toFixed(3)}</li>
        <li>Posterior: {num.toFixed(3)} / {den.toFixed(3)} = <strong>{f2(post)}</strong></li>
      </ol>
      <div className="bayes-bar" role="img" aria-label={`Posterior probability of uncontrolled fire under these assumptions: ${f2(post)}`}>
        <span style={{ width: `${post * 100}%` }} />
      </div>
      <p>
        Under these assumptions, P(uncontrolled fire | evidence) = <strong>{Math.round(post * 100)}%</strong> (prior {Math.round(v.prior * 100)}%).
      </p>
      <button type="button" className="btn-ghost" onClick={() => setV(DEFAULTS[key])}>Reset to defaults</button>
    </>
  );
}

export default function BayesView({ check }) {
  return (
    <section className="panel col-12" aria-labelledby="bayes-h">
      <h2 id="bayes-h">
        Bayesian reasoning <Badge type="illustrative">Illustrative assumptions, not calibrated values</Badge>
      </h2>
      <p className="sub">
        How much should a declaration change what we believe about a hotspot? Move the sliders to see how the answer depends
        on the assumptions.
      </p>
      {check ? <Reasoning key={check.hotspot.id + String(check.declared)} check={check} /> : <p className="empty">Select a hotspot (map or “Explain” in the table) to see the reasoning.</p>}
    </section>
  );
}
