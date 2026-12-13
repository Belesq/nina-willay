import Badge from './Badge.jsx';
import { useLiveLog } from '../lib/liveLog.js';
import { useLang } from '../i18n/index.jsx';

const limaToday = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Lima' }).format(new Date());

/** Today's Willaq confirmations from the public log (/api/log, real Telegram channel). Counts only, never names. */
export default function AckCounter() {
  const { lang } = useLang();
  const es = lang === 'es';
  const { data, error, loading } = useLiveLog();
  const rows = data?.rows ?? [];
  const latest = rows.reduce((d, r) => (r.date > d ? r.date : d), '');
  const day = rows.some((r) => r.date === limaToday()) ? limaToday() : latest;
  const sum = (k) => rows.filter((r) => r.date === day).reduce((n, r) => n + (r[k] ?? 0), 0);
  return (
    <section className={`panel col-12 ack-counter${data && day && sum('received') > 0 ? ' ack-pulse' : ''}`} aria-labelledby="ack-h">
      <h2 id="ack-h">
        <span className={`live-dot${error ? ' live-dot--amber' : ''}`} aria-hidden="true" />{' '}
        {es ? 'Confirmaciones del Willaq' : 'Willaq confirmations'} <Badge type="real">{es ? 'EN VIVO · Telegram' : 'LIVE · Telegram'}</Badge>
      </h2>
      {loading && <p className="meta" role="status">{es ? 'Cargando el registro público…' : 'Loading the public log…'}</p>}
      {error && <p className="meta" role="alert">{es ? `No se pudo cargar el registro público (${error}).` : `Could not load the public log (${error}).`}</p>}
      {data && !day && <p className="meta">{es ? 'Todavía no hay avisos en el registro público.' : 'No alerts in the public log yet.'}</p>}
      {data && day && (
        <p className="ack-counter-line">
          <strong>{day === limaToday() ? (es ? 'Hoy' : 'Today') : day}:</strong>{' '}
          {es
            ? `${sum('sent')} avisos enviados · ${sum('received')} ✅ recibidos · ${sum('relayed')} 📢 retransmitidos`
            : `${sum('sent')} alerts sent · ${sum('received')} ✅ received · ${sum('relayed')} 📢 relayed`}
        </p>
      )}
      <p className="meta">
        {es
          ? 'El Willaq confirma que recibió el aviso (✅) y declara si lo retransmitió (📢); no verifica que llegó a todos los hogares.'
          : 'The Willaq confirms receiving the warning (✅) and states whether they relayed it (📢); it does not verify that every household was reached.'}
      </p>
    </section>
  );
}
