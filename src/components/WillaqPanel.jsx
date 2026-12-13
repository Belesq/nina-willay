import { useEffect, useState } from 'react';
import { useLang } from '../i18n/index.jsx';
import { appendLog } from '../lib/auditLog.js';
import Badge from './Badge.jsx';

// DEMO ROLES ONLY: no names, no phone numbers. The real flow is the EN VIVO block (Telegram/call/SMS).

const DEMO_TIMEOUT_S = 45;
const KEY = 'ninawillay.willaq.v1';

const load = () => {
  try {
    return JSON.parse(localStorage.getItem(KEY)) ?? {};
  } catch {
    return {};
  }
};
const save = (all) => {
  try {
    localStorage.setItem(KEY, JSON.stringify(all));
  } catch {
    /* ignore */
  }
};

// status: idle → waiting_primary → confirmed_primary
//                               ↘ waiting_backup → confirmed_backup
//                                                ↘ unconfirmed
export default function WillaqPanel({ summary }) {
  const { t } = useLang();
  const c = summary.community;
  const people = { primary: t('willaq.primaryDemo', { name: c.name }), backup: t('willaq.backupDemo') };
  const stateKey = `${c.id}:${summary.date}`;
  const [all, setAll] = useState(load);
  const [now, setNow] = useState(Date.now());
  const st = all[stateKey] ?? { status: 'idle' };

  const update = (next) => {
    setAll((prev) => {
      const merged = { ...prev, [stateKey]: next };
      save(merged);
      return merged;
    });
  };
  const log = (text) => appendLog({ type: 'willaq', community: c.name, text });

  useEffect(() => {
    if (!st.status.startsWith('waiting')) return;
    const t = setInterval(() => setNow(Date.now()), 500);
    return () => clearInterval(t);
  }, [st.status]);

  // Auto-escalation when the demo timer runs out.
  useEffect(() => {
    if (!st.status.startsWith('waiting') || now < st.deadline) return;
    if (st.status === 'waiting_primary') {
      log(t('willaq.logNoPrimary', { p: people.primary, s: DEMO_TIMEOUT_S, b: people.backup }));
      update({ ...st, status: 'waiting_backup', deadline: Date.now() + DEMO_TIMEOUT_S * 1000 });
    } else {
      log(t('willaq.logNoBackup', { b: people.backup }));
      update({ ...st, status: 'unconfirmed' });
    }
  }, [now]); // eslint-disable-line react-hooks/exhaustive-deps

  function assign() {
    log(t('willaq.logAssigned', { date: summary.date, p: people.primary, b: people.backup }));
    update({ status: 'waiting_primary', assignedAt: Date.now(), deadline: Date.now() + DEMO_TIMEOUT_S * 1000 });
    setNow(Date.now());
  }
  function confirm() {
    const who = st.status === 'waiting_primary' ? people.primary : people.backup;
    log(t('willaq.logConfirmed', { who }));
    update({ ...st, status: st.status === 'waiting_primary' ? 'confirmed_primary' : 'confirmed_backup', confirmedAt: Date.now() });
  }
  function reset() {
    log(t('willaq.logReset'));
    update({ status: 'idle' });
  }

  const remaining = st.deadline ? Math.max(0, Math.ceil((st.deadline - now) / 1000)) : 0;
  const active = st.status === 'waiting_primary' ? 'primary' : st.status === 'waiting_backup' ? 'backup' : null;

  const STATUS = {
    idle: { cls: 'muted', text: t('willaq.idle') },
    waiting_primary: { cls: 'wait', text: t('willaq.waitingPrimary', { p: people.primary, s: remaining }) },
    waiting_backup: { cls: 'wait', text: t('willaq.waitingBackup', { b: people.backup, s: remaining }) },
    confirmed_primary: { cls: 'ok', text: t('willaq.confirmedPrimary', { p: people.primary }) },
    confirmed_backup: { cls: 'ok', text: t('willaq.confirmedBackup', { b: people.backup }) },
    unconfirmed: { cls: 'bad', text: t('willaq.unconfirmed') },
  }[st.status];

  return (
    <section className="panel col-12" aria-labelledby="willaq-h">
      <h2 id="willaq-h">
        {t('willaq.title')} <Badge type="demoPeople">{t('willaq.badge')}</Badge>
      </h2>
      <p className="sub">{t('willaq.sub', { s: DEMO_TIMEOUT_S, tz: t('time') })}</p>
      <p className="meta">{t('willaq.realFlow')}</p>
      <div className="willaq-grid">
        {[
          ['primary', t('willaq.assigned'), people.primary],
          ['backup', t('willaq.backup'), people.backup],
        ].map(([role, label, name]) => (
          <div key={role} className={`willaq-card ${active === role ? 'active' : ''}`}>
            <span className="meta">{label}</span>
            <strong>{name}</strong>
            <span className="meta">{t('willaq.noPhone')}</span>
          </div>
        ))}
      </div>
      <p className={`willaq-status ${STATUS.cls}`} role="status" aria-live="polite">{STATUS.text}</p>
      {st.status.startsWith('waiting') && (
        <div className="willaq-timer" aria-hidden="true">
          <span style={{ width: `${(remaining / DEMO_TIMEOUT_S) * 100}%` }} />
        </div>
      )}
      <div className="row">
        {st.status === 'idle' && (
          <button className="btn" type="button" onClick={assign}>{t(summary.dayOffset === 1 ? 'willaq.sendTomorrow' : 'willaq.sendToday')}</button>
        )}
        {active && (
          <button className="btn" type="button" onClick={confirm}>{t('willaq.mark', { who: active === 'primary' ? people.primary : people.backup })}</button>
        )}
        {st.status !== 'idle' && <button className="btn-ghost" type="button" onClick={reset}>{t('willaq.reset')}</button>}
      </div>
      <p className="meta">{t('willaq.note')}</p>
    </section>
  );
}
