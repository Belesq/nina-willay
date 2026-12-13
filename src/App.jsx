import { useEffect, useState } from 'react';
import Header from './components/Header.jsx';
import Dashboard from './components/Dashboard.jsx';
import CannotDoYet from './components/CannotDoYet.jsx';
import ErrorBoundary from './components/ErrorBoundary.jsx';
import Tour from './components/Tour.jsx';
import { IS_MOCK } from './engine/index.js';

function useRoute() {
  const get = () => (window.location.hash.startsWith('#/cannot-do-yet') ? 'cannot' : 'dashboard');
  const [route, setRoute] = useState(get);
  useEffect(() => {
    const on = () => {
      setRoute(get());
      if (window.location.hash.startsWith('#/') || !window.location.hash) window.scrollTo(0, 0);
    };
    window.addEventListener('hashchange', on);
    return () => window.removeEventListener('hashchange', on);
  }, []);
  return route;
}

export default function App() {
  const route = useRoute();
  return (
    <>
      <Header route={route} />
      <main id="content" tabIndex={-1}>
        {route === 'dashboard' && (
          <ErrorBoundary name="dashboard">
            <Dashboard />
          </ErrorBoundary>
        )}
        {route === 'dashboard' && (
          <Tour />
        )}
        {route === 'cannot' && <CannotDoYet />}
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
