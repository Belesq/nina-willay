import Badge from './Badge.jsx';
import SourceBadge from './SourceBadge.jsx';
import TabBar from './TabBar.jsx';
import Tour from './Tour.jsx';
import { IS_MOCK } from '../engine/index.js';

// Compact header, the same on every tab: name, data labels, tour button and the tab bar.
export default function Header({ tab, setTab, status }) {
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
            {status?.summary && <SourceBadge summary={status.summary} />}
            {status?.error && <Badge type="demo" title={status.error}>Weather unavailable</Badge>}
            {!status && <span className="badge badge-loading">Loading weather…</span>}
          </div>
          <Tour setTab={setTab} />
          <TabBar tab={tab} onChange={setTab} />
        </div>
      </header>
      <section className="disclaimer" aria-label="Important notice">
        <div className="inner">
          <strong aria-hidden="true">⚠</strong>
          <p>Experimental indicator. Does not guarantee safety. Follow local rules and authorities. Does not replace official warnings, authorities or firefighters.</p>
        </div>
      </section>
    </>
  );
}
