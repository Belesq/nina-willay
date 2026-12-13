import { TIME_LABEL } from '../engine/time.js';
import { useState } from 'react';
import { buildRadioScript, buildSMS } from '../engine/index.js';
import { appendLog } from '../lib/auditLog.js';
import Badge from './Badge.jsx';
import SourceBadge from './SourceBadge.jsx';

const LANGS = [
  { id: 'en', label: 'English' },
  { id: 'es', label: 'Español' },
];

export default function MessagesPanel({ summary }) {
  const [lang, setLang] = useState('en');
  const [copied, setCopied] = useState(null);
  const script = buildRadioScript(summary, lang);
  const sms = buildSMS(summary);
  const words = script.split(/\s+/).length;

  async function copy(kind, text) {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(kind);
      setTimeout(() => setCopied(null), 1500);
    } catch {
      setCopied('error');
    }
    appendLog({ type: 'message_copied', community: summary.community.name, text: `${kind} copied (${kind === 'Radio script' ? lang.toUpperCase() : 'SMS'})` });
  }

  return (
    <section className="panel col-12" aria-labelledby="msg-h">
      <h2 id="msg-h">Messages <SourceBadge summary={summary} /> <Badge type="demo">Not sent</Badge></h2>
      <p className="sub">Ready to read on community radio (~30 s) or send by SMS. Nothing is sent from this page. Hours are {TIME_LABEL}.</p>

      <h3 style={{ fontSize: '.95rem', margin: '8px 0' }}>Radio script</h3>
      <div className="tabs" role="tablist" aria-label="Radio script language">
        {LANGS.map((l) => (
          <button key={l.id} role="tab" type="button" aria-selected={lang === l.id} onClick={() => setLang(l.id)}>
            {l.label}
          </button>
        ))}
        <button type="button" role="tab" aria-selected="false" disabled title="Needs a native speaker recording">
          Quechua (pending native speaker)
        </button>
      </div>
      <p className="script" role="tabpanel" lang={lang}>{script}</p>
      <div className="row">
        <button className="btn-ghost" type="button" onClick={() => copy('Radio script', script)}>Copy script</button>
        <span className="meta">{words} words · about {Math.round(words / 2.5)} s read aloud</span>
      </div>

      <h3 style={{ fontSize: '.95rem', margin: '16px 0 8px' }}>SMS</h3>
      <p className="sms">{sms}</p>
      <div className="row">
        <button className="btn-ghost" type="button" onClick={() => copy('SMS', sms)}>Copy SMS</button>
        <span className="meta">{sms.length} characters{sms.length > 160 ? ' (more than 1 SMS)' : ' (1 SMS)'}</span>
      </div>
      <p className="meta" aria-live="polite">{copied === 'error' ? 'Copy failed: select the text manually.' : copied ? `${copied} copied.` : ''}</p>
      <p className="meta">SMS and calls are only sent with prior consent. No phone numbers are stored in this app.</p>
    </section>
  );
}
