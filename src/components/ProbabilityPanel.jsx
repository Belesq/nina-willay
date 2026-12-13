import Glossary from './Glossary.jsx';
import { useMemo } from 'react';
import { pct, probabilityFor } from '../lib/probability.js';
import { rich, useLang } from '../i18n/index.jsx';
import Badge from './Badge.jsx';

/** v0.3 calibrated probability of a satellite fire detection within 10 km (shown only because test skill > 0). */
export default function ProbabilityPanel({ summary, weather }) {
  const { t } = useLang();
  const r = useMemo(() => probabilityFor(summary.community, weather, summary.date), [summary, weather]);
  if (!r) return null;
  const num = (x, d) => x.toFixed(d);
  return (
    <section className="panel col-12 prob-panel" aria-labelledby="prob-h">
      <h2 id="prob-h">{t('prob.title')} <Badge type="experimental" /></h2>
      <Glossary terms={['auc', 'brier']} />
      <p className="prob-main">
        {rich(t(summary.replay ? 'prob.lineReplay' : 'prob.line', { p: pct(r.p), base: pct(r.base), date: summary.date, name: summary.community.name }))}
      </p>
      <p className="meta">{t('prob.test', { auc: num(r.test.auc, 2), brier: num(r.test.brier, 3), skill: num(r.test.skill, 2) })}</p>
      <p className="prob-caveat">{t('prob.caveat')}</p>
    </section>
  );
}
