import Badge from './Badge.jsx';
import { IS_MOCK } from '../engine/index.js';

export default function Header({ route }) {
  return (
    <>
      <a className="skip-link" href="#content">Skip to content</a>
      <header className="site-header">
        <div className="inner">
          <div className="brand">
            <svg aria-hidden="true" width="38" height="44" viewBox="0 0 38 44">
              <path fill="#d84a1b" d="M22 0C24 11 8 13 9 26Q2 22 4 16C-6 33 7 42 17 43C9 31 23 25 22 17Q32 29 22 43C42 38 43 18 22 0Z"/>
            </svg>
            <h1>Nina Willay</h1>
          </div>
          <div className="header-badges" aria-label="Data labels">
            <Badge type="experimental">Experimental indicator</Badge>
            {IS_MOCK && <Badge type="demo" title="The UI is running on the mock engine">Demo engine</Badge>}
          </div>
          <nav className="nav" aria-label="Main">
            <a href="#/" aria-current={route === 'dashboard' ? 'page' : undefined}>Overview</a>
            {route === 'dashboard' && <>
              <a href="#community-h">Valley map</a>
              <a href="#cycle-h">Daily cycle</a>
              <a href="#forecast">Forecast</a>
            </>}
            <a href="#/cannot-do-yet" aria-current={route === 'cannot' ? 'page' : undefined}>Limitations</a>
          </nav>
        </div>
      </header>
      <div className="disclaimer" role="note">
        <div className="inner">
          <strong>⚠</strong>
          <span>Experimental indicator. Does not guarantee safety. Follow local rules and authorities. Does not replace official warnings, authorities or firefighters.</span>
        </div>
      </div>
    </>
  );
}
