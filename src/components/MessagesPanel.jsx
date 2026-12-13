import { useEffect, useState } from 'react';
import { radioScript, smsShort } from '../lib/prevention.js';
import { appendLog } from '../lib/auditLog.js';
import { LANGS, useLang } from '../i18n/index.jsx';
import Badge from './Badge.jsx';
import SourceBadge from './SourceBadge.jsx';

export default function MessagesPanel({ summary }) {
  const { t, lang: uiLang } = useLang();
  // The script and SMS follow the interface language; the other language stays one click away.
  const [lang, setLang] = useState(uiLang);
  useEffect(() => setLang(uiLang), [uiLang]);
  const [copied, setCopied] = useState(null);
  const script = radioScript(summary, lang);
  // Exactly the SMS the server sends (Spanish, one GSM-7 segment, why line and /explica link).
  const sms = smsShort(summary);
  const words = script.split(/\s+/).length;

  async function copy(kind, text) {
    const what = t(kind === 'script' ? 'msg.radio' : 'msg.copySms').replace(/^Copy |^Copiar /, '');
    try {
      await navigator.clipboard.writeText(text);
      setCopied(what);
      setTimeout(() => setCopied(null), 1500);
    } catch {
      setCopied('error');
    }
    appendLog({ type: 'message_copied', community: summary.community.name, text: t('msg.logCopied', { what, lang: lang.toUpperCase() }) });
  }

  return (
    <section className="panel col-12" aria-labelledby="msg-h">
      <h2 id="msg-h">{t('msg.title')} <SourceBadge summary={summary} /> <Badge type="demo">{t('msg.notSent')}</Badge></h2>
      <p className="sub">{t('msg.sub', { tz: t('time') })}</p>

      <h3 style={{ fontSize: '.95rem', margin: '8px 0' }}>{t('msg.radio')}</h3>
      <div className="tabs" role="group" aria-label={t('msg.scriptLang')}>
        {LANGS.map((l) => (
          <button key={l.id} type="button" lang={l.id} aria-pressed={lang === l.id} onClick={() => setLang(l.id)}>
            {l.name}
          </button>
        ))}
        <button type="button" disabled title={t('msg.quechuaTitle')}>
          {t('msg.quechua')}
        </button>
      </div>
      <p className="script" lang={lang}>{script}</p>
      <div className="row">
        <button className="btn-ghost" type="button" onClick={() => copy('script', script)}>{t('msg.copyScript')}</button>
        <span className="meta">{t('msg.words', { n: words, s: Math.round(words / 2.5) })}</span>
      </div>

      <h3 style={{ fontSize: '.95rem', margin: '16px 0 8px' }}>SMS</h3>
      <p className="sms" lang="es">{sms}</p>
      <p className="meta">{t('msg.smsReal')}</p>
      <div className="row">
        <button className="btn-ghost" type="button" onClick={() => copy('sms', sms)}>{t('msg.copySms')}</button>
        <span className="meta">{t('msg.chars', { n: sms.length })}{sms.length > 160 ? t('msg.moreSms') : t('msg.oneSms')}</span>
      </div>
      <p className="meta" aria-live="polite">{copied === 'error' ? t('msg.copyFailed') : copied ? t('msg.copied', { what: copied }) : ''}</p>
      <p className="meta">{t('msg.consent')}</p>
    </section>
  );
}
