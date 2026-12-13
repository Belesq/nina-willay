import { useRef } from 'react';
import { TABS } from '../lib/tabs.js';
import { useLang } from '../i18n/index.jsx';

// Accessible tablist (WAI-ARIA tabs pattern): one tab in the Tab order, arrow keys / Home / End move between tabs.
// Top bar on desktop, fixed bottom bar on phones (CSS).
export default function TabBar({ tab, onChange }) {
  const { t: tr } = useLang();
  const refs = useRef({});
  const onKeyDown = (e) => {
    const i = TABS.findIndex((t) => t.id === tab);
    const next = { ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: TABS.length - 1 }[e.key];
    if (next === undefined) return;
    e.preventDefault();
    const t = TABS[(next + TABS.length) % TABS.length];
    onChange(t.id);
    refs.current[t.id]?.focus();
  };
  return (
    <nav className="tabbar" aria-label={tr('tabs.nav')}>
      <div role="tablist" aria-label={tr('tabs.list')} onKeyDown={onKeyDown}>
        {TABS.map((t) => (
          <button
            key={t.id}
            ref={(el) => { refs.current[t.id] = el; }}
            type="button"
            role="tab"
            id={`tab-${t.id}`}
            aria-controls={`panel-${t.id}`}
            aria-selected={tab === t.id}
            tabIndex={tab === t.id ? 0 : -1}
            onClick={() => onChange(t.id)}
          >
            <span className="tab-icon" aria-hidden="true">{t.icon}</span>
            <span className="tab-label">{tr(`tabs.${t.id}`)}</span>
          </button>
        ))}
      </div>
    </nav>
  );
}

/** Tab panel wrapper: stays mounted when hidden, so state (cycle result, Willaq timer, map) is kept across tabs. */
export function TabPanel({ id, active, children }) {
  return (
    <div role="tabpanel" id={`panel-${id}`} aria-labelledby={`tab-${id}`} hidden={!active} className="grid tabpanel">
      {children}
    </div>
  );
}
