import { useEffect, useState } from 'react';
import Badge from './Badge.jsx';
import { COMMUNITIES } from '../lib/communities.js';
import { BOT_USERNAME, useLiveLog } from '../lib/liveLog.js';
import { fmtDateTime } from '../engine/time.js';
import { rich, useLang } from '../i18n/index.jsx';

const nameOf = (id) => COMMUNITIES.find((c) => c.id === id)?.name ?? id;

// QR generated in the browser (no external image host, so the CSP stays strict).
function BotQr({ url, label }) {
  const [src, setSrc] = useState(null);
  useEffect(() => {
    let alive = true;
    import('qrcode') // loaded only when the block is shown
      .then(({ default: QRCode }) => QRCode.toString(url, { type: 'svg', margin: 1, errorCorrectionLevel: 'M' }))
      .then((svg) => alive && setSrc(`data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`))
      .catch(() => alive && setSrc(null));
    return () => {
      alive = false;
    };
  }, [url]);
  return src ? <img className="tg-qr" src={src} width="148" height="148" alt={label} /> : null;
}

/** Real Telegram channel: live counts from /api/log, shown next to the Willaq demo. */
// "Telegram 3/2 · Voz 1/1 · SMS 1": sent / ✅ per channel (counts only, never numbers).
function channelText(ch, t) {
  if (!ch) return '—';
  const parts = [];
  if (ch.telegram?.sent) parts.push(`${t('live.ch.telegram')} ${ch.telegram.sent}/${ch.telegram.received}`);
  if (ch.voz?.sent || ch.voz?.failed) parts.push(`${t('live.ch.voz')} ${ch.voz.sent}/${ch.voz.received}${ch.voz.failed ? ` (${t('live.ch.failed', { n: ch.voz.failed })})` : ''}`);
  if (ch.sms?.sent || ch.sms?.failed) parts.push(`${t('live.ch.sms')} ${ch.sms.sent}${ch.sms.failed ? ` (${t('live.ch.failed', { n: ch.sms.failed })})` : ''}`);
  return parts.join(' · ') || '—';
}

export default function TelegramLive() {
  const { t, lang } = useLang();
  const es = lang === 'es';
  const { data, error, loading, refresh } = useLiveLog();
  const rows = data?.rows ?? [];
  const link = BOT_USERNAME ? `https://t.me/${BOT_USERNAME}` : null;

  return (
    <section className="panel col-12" aria-labelledby="tglive-h">
      <h2 id="tglive-h">
        {t('live.title')} {data && <Badge type="real">{t('live.badge')}</Badge>}
        {error && <Badge type="demo">{es ? 'Registro sin conexión' : 'Log disconnected'}</Badge>}
      </h2>
      {data && <p className="sub">{rich(t('live.sub'))}</p>}

      {loading && <p className="meta" role="status">{t('live.loading')}</p>}
      {error && (
        <div role="status">
          <p>{error === 'local'
            ? (es ? 'Esta vista local no tiene acceso al registro de Telegram. La simulación Willaq funciona aquí y no envía mensajes.' : 'This local preview has no Telegram log connection. The Willaq simulation runs here without sending messages.')
            : (es ? 'El registro de Telegram no está disponible. No se pueden verificar las entregas.' : 'The Telegram log is unavailable. Deliveries cannot be verified.')}</p>
          <button type="button" className="btn-ghost" onClick={refresh}>{t('live.refresh')}</button>
        </div>
      )}
      {data && rows.length === 0 && <p className="meta">{t('live.empty')}</p>}
      {rows.length > 0 && (
        <div className="table-wrap">
          <table className="tg-table">
            <caption className="meta">{t('live.caption', { days: data.days })}</caption>
            <thead>
              <tr>
                {['date', 'community', 'sent', 'received', 'relayed', 'escalated', 'median', 'notices', 'channels'].map((k) => (
                  <th key={k} scope="col">{t(`live.cols.${k}`)}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={`${r.date}-${r.community}`}>
                  <td data-label={t('live.cols.date')}>{r.date}</td>
                  <td data-label={t('live.cols.community')}>{nameOf(r.community)}</td>
                  <td data-label={t('live.cols.sent')}>{r.sent}</td>
                  <td data-label={t('live.cols.received')}>{r.received}</td>
                  <td data-label={t('live.cols.relayed')}>{r.relayed}</td>
                  <td data-label={t('live.cols.escalated')}>{r.escalated}</td>
                  <td data-label={t('live.cols.median')}>{r.medianMinutesToAck == null ? '—' : t('live.minutes', { n: r.medianMinutesToAck })}</td>
                  <td data-label={t('live.cols.notices')}>{r.notices}</td>
                  <td data-label={t('live.cols.channels')}>{channelText(r.channels, t)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {data && (
        <p className="meta">
          {t('live.updated', { time: fmtDateTime(data.generatedAt), tz: t('time') })}{' '}
          <button type="button" className="btn-ghost" onClick={refresh}>{t('live.refresh')}</button>
        </p>
      )}

      {link && (
        <div className="tg-join">
          <BotQr url={link} label={t('live.qrAlt', { bot: BOT_USERNAME })} />
          <div>
            <h3>{t('live.joinTitle')}</h3>
            <p>{rich(t('live.joinText'))}</p>
            <a className="btn" href={link} target="_blank" rel="noopener noreferrer">{t('live.joinLink', { bot: BOT_USERNAME })}</a>
          </div>
        </div>
      )}
    </section>
  );
}
