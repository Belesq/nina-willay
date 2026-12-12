import Badge from './Badge.jsx';
import { IS_MOCK } from '../engine/index.js';

export default function Header({ route }) {
  return (
    <>
      <a className="skip-link" href="#content">Skip to content</a>
      <header className="site-header">
        <div className="inner">
          <div className="brand">
            <h1>Nina Willay</h1>
            <p>Community burn early warning · Sacred Valley, Cusco</p>
          </div>
          <div className="header-badges" aria-label="Data labels">
            <Badge type="experimental">Experimental indicator</Badge>
            {IS_MOCK && <Badge type="demo" title="The UI is running on the mock engine">Demo engine</Badge>}
          </div>
          <nav className="nav" aria-label="Main">
            <a href="#/" aria-current={route === 'dashboard' ? 'page' : undefined}>Dashboard</a>
            <a href="#/cannot-do-yet" aria-current={route === 'cannot' ? 'page' : undefined}>What it cannot do yet</a>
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
