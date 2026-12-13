import { fmtDateTime, TIME_LABEL } from '../engine/time.js';
import { useEffect, useState } from 'react';
import { readLog, clearLog } from '../lib/auditLog.js';
import Badge from './Badge.jsx';

export default function AuditLog() {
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
      <h2 id="log-h">Audit log <Badge type="demo">Demo · this browser only</Badge></h2>
      <p className="sub">
        Every cycle and message action is recorded with a timestamp so decisions can be reviewed later. Stored only in this
        browser's localStorage; nothing is sent to a server. Times in {TIME_LABEL}.
      </p>
      {log.length === 0 ? (
        <p className="empty">No entries yet. Press “Run today's cycle now”.</p>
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
        <button className="btn-ghost" type="button" onClick={clearLog} disabled={!log.length}>Clear log</button>
        <span className="meta">{log.length} entries</span>
      </div>
    </section>
  );
}
