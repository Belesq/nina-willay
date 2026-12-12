import { useEffect, useState } from 'react';
import Header from './components/Header.jsx';
import Dashboard from './components/Dashboard.jsx';
import CannotDoYet from './components/CannotDoYet.jsx';
import ErrorBoundary from './components/ErrorBoundary.jsx';

function useRoute() {
  const get = () => (window.location.hash.startsWith('#/cannot-do-yet') ? 'cannot' : 'dashboard');
  const [route, setRoute] = useState(get);
  useEffect(() => {
    const on = () => {
      setRoute(get());
      window.scrollTo(0, 0);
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
        {route === 'cannot' && <CannotDoYet />}
      </main>
      <footer className="site-footer">
        Nina Willay — Blind Spot Hackathon 2026 prototype. Weather: Open-Meteo (when the real engine is connected). Not an official warning system.
      </footer>
    </>
  );
}
