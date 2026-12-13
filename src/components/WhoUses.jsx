import { useLang } from '../i18n/index.jsx';
import { BOT_USERNAME } from '../lib/liveLog.js';

// "Who uses what?": one line per audience, each with buttons to the part of the app made for it.
export default function WhoUses({ setTab, openSimple }) {
  const { t } = useLang();
  const go = (tab, id) => {
    setTab(tab);
    if (id) setTimeout(() => document.getElementById(id)?.scrollIntoView({ block: 'start' }), 120);
  };
  const rows = [
    {
      who: t('who.farmer'),
      items: [
        { label: t('who.radio'), onClick: () => go('communicate', 'msg-h') },
        { label: t('who.call'), onClick: () => go('communicate', 'phone-h') },
        BOT_USERNAME ? { label: t('who.telegram'), href: `https://t.me/${BOT_USERNAME}` } : null,
        { label: t('who.card'), onClick: () => go('communicate', 'a5-h') },
      ],
    },
    { who: t('who.willaq'), items: [{ label: t('who.alert'), onClick: () => go('communicate', 'tglive-h') }, { label: t('who.simple'), onClick: openSimple, primary: true }] },
    { who: t('who.municipality'), items: [{ label: t('who.map'), onClick: () => go('map') }] },
    { who: t('who.jury'), items: [{ label: t('who.about'), onClick: () => go('about') }] },
  ];
  return (
    <nav className="who-uses" aria-labelledby="who-h">
      <h2 id="who-h">{t('who.title')}</h2>
      <ul>
        {rows.map((r) => (
          <li key={r.who}>
            <strong>{r.who}</strong>
            <span className="who-arrow" aria-hidden="true">→</span>
            <span className="who-items">
              {r.items.filter(Boolean).map((it) =>
                it.href ? (
                  <a key={it.label} className="who-btn" href={it.href} target="_blank" rel="noopener noreferrer">{it.label}</a>
                ) : (
                  <button key={it.label} type="button" className={`who-btn${it.primary ? ' who-primary' : ''}`} onClick={it.onClick}>{it.label}</button>
                ),
              )}
            </span>
          </li>
        ))}
      </ul>
    </nav>
  );
}
