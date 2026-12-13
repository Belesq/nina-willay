import { useEffect, useState } from 'react';
import { useLang } from '../i18n/index.jsx';

const ORDER = ['openmeteo', 'firms', 'telegram', 'daily', 'twilio', 'redis', 'station'];
const fmt = (iso, lang) => (iso ? new Date(iso).toLocaleString(lang === 'es' ? 'es-PE' : 'en-GB', { timeZone: 'America/Lima', day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' }) : '—');

/** /estado — live health of every real component and the log of the last automatic 05:00 cycle. */
export default function StatusPage() {
  const { t, lang, setLang } = useLang();
  const [s, setS] = useState({ status: 'loading' });
  useEffect(() => {
    let alive = true;
    fetch('/api/status')
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error(`HTTP ${r.status}`))))
      .then((d) => alive && setS({ status: 'ok', d }))
      .catch(() => alive && setS({ status: 'error' }));
    return () => { alive = false; };
  }, []);
  const comps = s.d ? ORDER.map((id) => s.d.components.find((c) => c.id === id)).filter(Boolean) : [];
  return (
    <main id="content" className="explain-page status-page">
      <header className="explain-top">
        <a href="/" className="explain-home">Nina Willay</a>
        <span>{t('status.title')}</span>
        <button type="button" className="btn-ghost" onClick={() => setLang(lang === 'es' ? 'en' : 'es')}>{lang === 'es' ? 'English' : 'Español'}</button>
      </header>
      <h1 className="status-h1">{t('status.title')}</h1>
      <p className="status-caption"><strong>{t('status.caption')}</strong></p>
      <p className="explain-disclaimer">{t('simple.disclaimer')}</p>
      {s.status === 'loading' && <p role="status">{t('status.loading')}</p>}
      {s.status === 'error' && <p className="error" role="alert">{t('status.error')}</p>}
      {s.status === 'ok' && (
        <>
          <p className="meta">{t('status.checked', { at: fmt(s.d.checkedAt, lang) })}</p>
          <ul className="status-list">
            {comps.map((c) => (
              <li key={c.id} className={`status-${c.state}`}>
                <span className="status-dot" aria-hidden="true" />
                <span className="status-name">{t(`status.c.${c.id}`)}</span>
                <span className="status-state">{t(`status.s.${c.state}`)}</span>
                <span className="status-last">{t('status.last', { at: fmt(c.lastSuccess, lang) })}</span>
                {c.detail && <span className="status-detail meta">{c.detail}</span>}
              </li>
            ))}
          </ul>
          <h2>{t('status.logTitle')}</h2>
          {s.d.cycle ? (
            <>
              <p className="meta">{t('status.logMeta', { date: s.d.cycle.date, start: fmt(s.d.cycle.startedAt, lang), end: fmt(s.d.cycle.finishedAt, lang), how: t(s.d.cycle.automatic ? 'status.auto' : 'status.manual') })}</p>
              <ol className="status-steps">
                {s.d.cycle.steps.map((st) => (
                  <li key={st.step}><strong>{t(`status.step.${st.step}`)}</strong> <span className="meta">{fmt(st.at, lang)}</span><br />{st.outcome}</li>
                ))}
              </ol>
            </>
          ) : (
            <p>{t('status.noLog')}</p>
          )}
          <p className="meta">{t('status.note')}</p>
        </>
      )}
    </main>
  );
}
