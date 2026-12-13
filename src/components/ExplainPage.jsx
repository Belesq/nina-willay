import { useEffect, useState } from 'react';
import { useLang } from '../i18n/index.jsx';
import { COMMUNITIES } from '../data/communities.js';
import { fetchHourly } from '../engine/weather.js';
import { dailySummary } from '../engine/risk.js';
import PhysicsExplainer from './PhysicsExplainer.jsx';

/** /explica?c=calca&h=14 — the explainer full screen (linked from Telegram and SMS). */
export default function ExplainPage() {
  const { t, lang, setLang } = useLang();
  const params = new URLSearchParams(window.location.search);
  const community = COMMUNITIES.find((c) => c.id === params.get('c')) ?? COMMUNITIES[0];
  const h = Number(params.get('h'));
  const [state, setState] = useState({ status: 'loading' });
  useEffect(() => {
    let alive = true;
    fetchHourly(community.lat, community.lon)
      .then((w) => alive && setState({ status: 'ok', summary: dailySummary(community, w, 0) }))
      .catch(() => alive && setState({ status: 'error' }));
    return () => { alive = false; };
  }, [community]);
  return (
    <main id="content" className="explain-page">
      <header className="explain-top">
        <a href="/" className="explain-home">Nina Willay</a>
        <span>{community.name}</span>
        <button type="button" className="btn-ghost" onClick={() => setLang(lang === 'es' ? 'en' : 'es')}>{lang === 'es' ? 'English' : 'Español'}</button>
      </header>
      <p className="explain-disclaimer">{t('simple.disclaimer')} {t('simple.notPermit')}</p>
      {state.status === 'loading' && <p role="status">{t('simple.loading')}</p>}
      {state.status === 'error' && <p className="error" role="alert">{t('simple.error')}</p>}
      {state.status === 'ok' && <PhysicsExplainer summary={state.summary} initialHour={Number.isInteger(h) && h >= 6 && h <= 18 ? h : null} full />}
    </main>
  );
}
