import { useEffect, useState } from 'react';
import { useLang } from '../i18n/index.jsx';

import { fetchHourly } from '../engine/weather.js';
import { COMMUNITIES } from '../lib/communities.js';
import { loadSatellite } from '../lib/satellite.js';

async function readStatus(signal) {
  const response = await fetch('/api/status', { signal, headers: { Accept: 'application/json' } });
  if (!response.ok || !response.headers.get('content-type')?.includes('application/json')) throw new Error();
  const data = await response.json();
  if (data?.scope === 'local') {
    const calca = COMMUNITIES.find(c => c.id === 'calca');
    const [weather, replay] = await Promise.allSettled([
      fetchHourly(calca.lat, calca.lon, url => fetch(url, { signal })),
      loadSatellite(),
    ]);
    return {
      status: 'local', checkedAt: new Date().toISOString(),
      forecast: Boolean(weather.value?.hours?.length),
      count: replay.value?.kind === 'replay' ? replay.value.hotspots.length : null,
    };
  }
  if (!data?.ok || !Array.isArray(data.components) || (data.cycle && !Array.isArray(data.cycle.steps))) throw new Error();
  return { status: 'ok', d: data };
}

const ORDER = ['openmeteo', 'firms', 'telegram', 'daily', 'twilio', 'redis', 'station'];
const fmt = (iso, lang) => (iso ? new Date(iso).toLocaleString(lang === 'es' ? 'es-PE' : 'en-GB', { timeZone: 'America/Lima', day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' }) : '—');

/** /estado — live health of every real component and the log of the last automatic 05:00 cycle. */
export default function StatusPage() {
  const { t, lang, setLang } = useLang();
  const [s, setS] = useState({ status: 'loading' });
  const es = lang === 'es';
  const [attempt, retry] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    let alive = true;
    const timeout = setTimeout(() => controller.abort(), 15000);
    setS({ status: 'loading' });
    readStatus(controller.signal).then(result => alive && setS(result))
      .catch(() => alive && setS({ status: 'error' }))
      .finally(() => clearTimeout(timeout));
    return () => { alive = false; clearTimeout(timeout); controller.abort(); };
  }, [attempt]);
  const comps = s.d ? ORDER.map((id) => s.d.components.find((c) => c.id === id)).filter(Boolean) : [];
  return (
    <main id="content" className="explain-page status-page">
      <header className="explain-top">
        <a href="/" className="explain-home">Nina Willay</a>
        <span>{t('status.title')}</span>
        <button type="button" className="btn-ghost" onClick={() => setLang(lang === 'es' ? 'en' : 'es')}>{lang === 'es' ? 'English' : 'Español'}</button>
      </header>
      <h1 className="status-h1">{t('status.title')}</h1>
      {s.status === 'ok' && <p className="status-caption"><strong>{t('status.caption')}</strong></p>}
      <p className="explain-disclaimer">{t('simple.disclaimer')}</p>
      {s.status === 'loading' && <p role="status">{t('status.loading')}</p>}
      {s.status === 'error' && <p className="error" role="alert">{t('status.error')}</p>}
      {s.status === 'local' && (
        <section className="panel">
          <h2>{es ? 'Comprobación local' : 'Local checks'}</h2>
          <p>{t('status.checked', { at: fmt(s.checkedAt, lang) })}</p>
          <ul>
            <li>Open-Meteo · Calca — {s.forecast ? (es ? 'pronóstico recibido' : 'forecast received') : (es ? 'sin respuesta válida' : 'no valid response')}</li>
            <li>NASA FIRMS — {s.count == null ? (es ? 'archivo no disponible' : 'archive unavailable') : s.count + (es ? ' detecciones históricas' : ' historical detections')}</li>
          </ul>
          <p>{es ? 'Esta vista no ejecuta las funciones del servidor. No se puede verificar aquí el bot de Telegram, el ciclo automático ni los demás servicios remotos.' : 'This preview does not run server functions. It cannot verify Telegram, the daily cycle or other remote services.'}</p>
          <a href="/#communicate">{es ? 'Probar Willaq en modo demo' : 'Try the Willaq demo'} →</a>
        </section>
      )}
      {s.status !== 'loading' && <button type="button" className="btn-ghost" onClick={() => retry(n => n + 1)}>{t('live.refresh')}</button>}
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
