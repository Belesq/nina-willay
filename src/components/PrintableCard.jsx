import { useEffect, useMemo, useState } from 'react';
import { BOT_USERNAME } from '../lib/liveLog.js';
import { buildA5Svg, downloadA5Svg } from '../lib/a5card.js';
import { appendLog } from '../lib/auditLog.js';
import { rich, useLang } from '../i18n/index.jsx';
import Badge from './Badge.jsx';
import SourceBadge from './SourceBadge.jsx';

// Telegram contact line + QR for the card, generated locally (qrcode is loaded only when the card is shown).
function useBotQr() {
  const [contact, setContact] = useState(null);
  useEffect(() => {
    if (!BOT_USERNAME) return undefined;
    let alive = true;
    import('qrcode')
      .then(({ default: QRCode }) => {
        const { modules } = QRCode.create(`https://t.me/${BOT_USERNAME}`, { errorCorrectionLevel: 'M' });
        if (alive) setContact({ bot: BOT_USERNAME, qr: { size: modules.size, data: Array.from(modules.data) } });
      })
      .catch(() => alive && setContact({ bot: BOT_USERNAME, qr: null }));
    return () => { alive = false; };
  }, []);
  return contact;
}

export default function PrintableCard({ summary }) {
  const { t, lang } = useLang();
  const contact = useBotQr();
  const src = useMemo(() => `data:image/svg+xml;charset=utf-8,${encodeURIComponent(buildA5Svg(summary, lang, contact))}`, [summary, lang, contact]);

  function download() {
    downloadA5Svg(summary, lang, contact);
    appendLog({ type: 'card_downloaded', community: summary.community.name, text: t('a5.log', { date: summary.date }) });
  }

  return (
    <section className="panel col-12" aria-labelledby="a5-h">
      <h2 id="a5-h">{t('a5.title')} <Badge type="experimental" /> <SourceBadge summary={summary} /></h2>
      <p className="a5-use">{rich(t('a5.use'))}</p>
      <p className="sub">{t('a5.sub', { tz: t('time') })}</p>
      <div className="a5-layout">
        <img className="a5-preview" src={src} alt={t('a5.alt', { name: summary.community.name, date: summary.date })} />
        <div>
          <button className="btn" type="button" onClick={download}>{t('a5.download')}</button>
          <ul className="meta" style={{ paddingLeft: 18 }}>
            <li>{t('a5.wind')}</li>
            <li>{t('a5.humidity')}</li>
            <li>{t('a5.print')}</li>
          </ul>
        </div>
      </div>
    </section>
  );
}
