import { useCallback, useEffect, useState } from 'react';
import Header from './components/Header.jsx';
import Dashboard from './components/Dashboard.jsx';
import ErrorBoundary from './components/ErrorBoundary.jsx';
import { IS_MOCK } from './engine/index.js';
import { DEFAULT_TAB, tabFromHash } from './lib/tabs.js';
import { isSimplePath, useLang } from './i18n/index.jsx';
import WhoUses from './components/WhoUses.jsx';
import HowItWorks from './components/HowItWorks.jsx';

// One URL; the hash picks the tab (#today, #communicate, #map, #about). No router.
function useTab() {
  const [tab, setTabState] = useState(() => tabFromHash(window.location.hash) ?? DEFAULT_TAB);
  useEffect(() => {
    const on = () => {
      const t = tabFromHash(window.location.hash);
      if (t) setTabState(t); // other hashes (e.g. #content from the skip link) keep the current tab
    };
    window.addEventListener('hashchange', on);
    return () => window.removeEventListener('hashchange', on);
  }, []);
  const setTab = useCallback((t) => {
    setTabState(t);
    if (window.location.hash !== `#${t}`) window.history.replaceState(null, '', `#${t}`);
  }, []);
  // Old link to the limits page: open About and scroll to it.
  useEffect(() => {
    if (window.location.hash.startsWith('#/cannot-do-yet')) {
      window.history.replaceState(null, '', '#about');
      setTimeout(() => document.getElementById('cdy-h')?.scrollIntoView(), 50);
    }
  }, []);
  return [tab, setTab];
}

export default function App() {
  const { t, lang } = useLang();
  const [tab, setTab] = useTab();
  const [status, setStatus] = useState(null); // weather source/time, shown as a badge in the header
  const [simple, setSimpleState] = useState(isSimplePath);
  const setSimple = useCallback((on) => {
    setSimpleState(on);
    window.history.replaceState(null, '', on ? '/simple' : `/#${tab}`);
    window.scrollTo(0, 0);
  }, [tab]);
  useEffect(() => { window.scrollTo(0, 0); }, [tab]);
  return (
    <>
      <Header tab={tab} setTab={setTab} status={status} simple={simple} setSimple={setSimple} />
      <main id="content" tabIndex={-1}>
        {!simple && tab === 'today' && (
          <section className="field-masthead" aria-labelledby="field-title">
            <div className="field-copy">
              <p className="field-kicker">{lang === 'es' ? '01 · VALLE SAGRADO, CUSCO' : '01 · SACRED VALLEY, CUSCO'}</p>
              <h2 id="field-title">{lang === 'es' ? 'Prevenir empieza antes del primer fósforo.' : 'Prevention starts before the first match.'}</h2>
              <p>{lang === 'es'
                ? 'Cada mañana: qué horas evitar el fuego, por qué, y la confirmación de que el aviso llegó.'
                : 'Every morning: which hours to avoid fire, why, and confirmation that the alert arrived.'}</p>
              <div className="field-actions">
                <button className="field-primary" type="button" onClick={() => setTab('map')}>{lang === 'es' ? 'Abrir el mapa' : 'Open the map'} <span aria-hidden="true">↗</span></button>
                <button className="field-secondary" type="button" onClick={() => setTab('communicate')}>{lang === 'es' ? 'Preparar un mensaje' : 'Prepare a message'} <span aria-hidden="true">→</span></button>
              </div>
              <a className="field-outlook-link" href="#today-outlook-title">{lang === 'es' ? 'Ver el panorama de hoy ↓' : 'Jump to today’s outlook ↓'}</a>
              <p className="field-index">{lang === 'es' ? 'CLIMA / TERRITORIO / COMUNIDAD' : 'WEATHER / TERRITORY / COMMUNITY'}</p>
            </div>
            <figure className="field-illustration">
              <img src="/valley-800.webp" width="800" height="267" alt={lang === 'es' ? 'Ilustración grabada del paisaje del Valle Sagrado' : 'Engraved illustration of the Sacred Valley landscape'} fetchPriority="high" />
              <svg className="field-signal" viewBox="0 0 800 360" preserveAspectRatio="none" aria-hidden="true" focusable="false">
                <path className="field-signal__line field-signal__line--one" d="M86 78 C190 38 276 126 382 100 S564 65 694 112" />
                <path className="field-signal__line field-signal__line--two" d="M104 105 C214 76 278 155 394 132 S568 102 720 146" />
                <path className="field-signal__line field-signal__line--three" d="M124 133 C222 110 302 183 416 164 S586 140 744 178" />
                <circle className="field-signal__point" cx="694" cy="112" r="4" />
                <circle className="field-signal__point field-signal__point--two" cx="720" cy="146" r="3" />
                <circle className="field-signal__point field-signal__point--three" cx="744" cy="178" r="3" />
              </svg>
              <figcaption>{lang === 'es' ? 'Un territorio, muchas señales que revisar.' : 'One landscape, many signals to read.'}</figcaption>
            </figure>
          </section>
        )}
        <ErrorBoundary name="dashboard">
          <Dashboard tab={tab} setTab={setTab} onStatus={setStatus} simple={simple} />
        </ErrorBoundary>
        {!simple && tab === 'about' && (
          <div className="home-navigation home-navigation--about">
            <HowItWorks setTab={setTab} />
            <WhoUses setTab={setTab} openSimple={() => setSimple(true)} />
          </div>
        )}
      </main>
      <footer className="site-footer">
        <p>
          {t('footer.text', { weather: IS_MOCK ? t('footer.mock') : t('footer.live') })}
        </p>
        <p className="attribution">
          <a href="https://open-meteo.com/" target="_blank" rel="noopener noreferrer">{t('footer.openMeteo')}</a>
          {' · '}
          <a href="https://firms.modaps.eosdis.nasa.gov/" target="_blank" rel="noopener noreferrer">{t('footer.firms')}</a>
          {' · '}
          {t('footer.osm')}
        </p>
      </footer>
    </>
  );
}

