import { fmtDateTime } from '../engine/time.js';
import { useEffect, useState } from 'react';
import { readLog, clearLog } from '../lib/auditLog.js';
import { useLang } from '../i18n/index.jsx';
import Badge from './Badge.jsx';

export default function AuditLog() {
  const { t } = useLang();
  const [log, setLog] = useState(readLog);
  useEffect(() => {
    const on = () => setLog(readLog());
    window.addEventListener('ninawillay:log', on);
    window.addEventListener('storage', on);
    return () => {
      window.removeEventListener('ninawillay:log', on);
      window.removeEventListener('storage', on);
    };
  }, []);

  return (
    <section className="panel col-12" aria-labelledby="log-h">
      <h2 id="log-h">{t('log.title')} <Badge type="demo">{t('log.badge')}</Badge></h2>
      <p className="sub">{t('log.sub', { tz: t('time') })}</p>
      {log.length === 0 ? (
        <p className="empty">{t('log.empty')}</p>
      ) : (
        <ol className="log">
          {log.map((e, i) => (
            <li key={`${e.at}-${i}`}>
              <time dateTime={e.at}>{fmtDateTime(e.at)}</time>
              <strong>{e.community}</strong> — {e.text}
            </li>
          ))}
        </ol>
      )}
      <div className="row" style={{ marginTop: 10 }}>
        <button className="btn-ghost" type="button" onClick={clearLog} disabled={!log.length}>{t('log.clear')}</button>
        <span className="meta">{t('log.entries', { n: log.length })}</span>
      </div>
    </section>
  );
}
