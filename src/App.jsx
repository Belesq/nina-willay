import { useCallback, useEffect, useState } from 'react';
import Header from './components/Header.jsx';
import Dashboard from './components/Dashboard.jsx';
import ErrorBoundary from './components/ErrorBoundary.jsx';
import { IS_MOCK } from './engine/index.js';
import { DEFAULT_TAB, tabFromHash } from './lib/tabs.js';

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
  const [tab, setTab] = useTab();
  const [status, setStatus] = useState(null); // weather source/time, shown as a badge in the header
  useEffect(() => { window.scrollTo(0, 0); }, [tab]);
  return (
    <>
      <Header tab={tab} setTab={setTab} status={status} />
      <main id="content" tabIndex={-1}>
        <ErrorBoundary name="dashboard">
          <Dashboard tab={tab} setTab={setTab} onStatus={setStatus} />
        </ErrorBoundary>
      </main>
      <footer className="site-footer">
        <p>
          Nina Willay — Blind Spot Hackathon 2026 prototype. Weather: {IS_MOCK ? 'DEMO DATA (mock engine, not a forecast)' : 'Open-Meteo, live forecast'}. Not an official warning system.
        </p>
        <p className="attribution">
          <a href="https://open-meteo.com/" target="_blank" rel="noopener noreferrer">Weather data by Open-Meteo.com</a>
          {' · '}
          <a href="https://firms.modaps.eosdis.nasa.gov/" target="_blank" rel="noopener noreferrer">Fire data: NASA FIRMS</a>
          {' · '}
          Map © OpenStreetMap contributors
        </p>
      </footer>
    </>
  );
}
