import Badge from './Badge.jsx';
import SourceBadge from './SourceBadge.jsx';
import TabBar from './TabBar.jsx';
import Tour from './Tour.jsx';
import { IS_MOCK } from '../engine/index.js';
import { fmtDateTime } from '../engine/time.js';
import { LANGS, useLang } from '../i18n/index.jsx';

// EN/ES switch. Default English (judges); the choice is saved in this browser.
function LangSwitch() {
  const { lang, setLang, t } = useLang();
  return (
    <div className="lang-switch" role="group" aria-label={t('header.language')}>
      {LANGS.map((l) => (
        <button key={l.id} type="button" lang={l.id} aria-pressed={lang === l.id} title={l.name} onClick={() => setLang(l.id)}>
          <span aria-hidden="true">{l.short}</span>
          <span className="visually-hidden">{l.name}</span>
        </button>
      ))}
    </div>
  );
}

// Shown on every tab when there is no connection or the app is showing a saved copy of the weather.
function OfflineBanner({ status }) {
  const { t } = useLang();
  const offline = status?.online === false;
  const saved = status?.summary?.saved;
  if (!offline && !saved) return null;
  const time = status?.summary?.fetchedAt ? fmtDateTime(status.summary.fetchedAt) : null;
  const text = !time
    ? t('offline.none')
    : t(offline ? 'offline.banner' : 'offline.unavailable', { time, tz: t('time') });
  return (
    <div className="offline-banner" role="status">
      <div className="inner">
        <span aria-hidden="true">⚡</span>
        <p>{text}</p>
      </div>
    </div>
  );
}

// Compact header, the same on every tab: name, data labels, language, tour button and the tab bar.
export default function Header({ tab, setTab, status, simple = false, setSimple }) {
  const { t } = useLang();
  return (
    <>
      <a className="skip-link" href="#content">{t('header.skip')}</a>
      <header className="site-header">
        <div className="inner">
          <div className="brand">
            <h1>Nina Willay</h1>
            <p>{t('header.tagline')}</p>
          </div>
          <div className="header-badges" aria-label={t('header.dataLabels')}>
            <Badge type="experimental">{t('header.experimental')}</Badge>
            {IS_MOCK && <Badge type="demo" title={t('header.demoEngineTitle')}>{t('header.demoEngine')}</Badge>}
            {status?.summary && <SourceBadge summary={status.summary} />}
            {status?.error && <Badge type="demo" title={status.error}>{t('header.weatherUnavailable')}</Badge>}
            {!status?.summary && !status?.error && <span className="badge badge-loading">{t('header.loading')}</span>}
          </div>
          <div className="header-actions">
            <LangSwitch />
            {setSimple && (
              <button type="button" className="btn simple-toggle" aria-pressed={simple} onClick={() => setSimple(!simple)}>
                {simple ? t('simple.full') : t('simple.toggle')}
              </button>
            )}
            {!simple && <Tour setTab={setTab} />}
            {!simple && <a className="btn-ghost status-link" href="/estado">{t('status.link')}</a>}
          </div>
          {!simple && <TabBar tab={tab} onChange={setTab} />}
        </div>
      </header>
      <OfflineBanner status={status} />
      <section className="disclaimer" aria-label={t('header.notice')}>
        <div className="inner">
          <strong aria-hidden="true">⚠</strong>
          <p>{t('header.disclaimerLong')}</p>
        </div>
      </section>
    </>
  );
}
