import { useEffect, useState } from 'react';
import { TIME_LABEL } from '../engine/time.js';
import { appendLog } from '../lib/auditLog.js';
import Badge from './Badge.jsx';

// FICTIONAL DEMO PEOPLE. No real names, no phone numbers.
const WILLAQ = {
  calca: { primary: 'Rosa Q. (fictional)', backup: 'Julián M. (fictional)' },
  pisac: { primary: 'Elena T. (fictional)', backup: 'Hugo C. (fictional)' },
  urubamba: { primary: 'Martín Y. (fictional)', backup: 'Nilda P. (fictional)' },
  ollantaytambo: { primary: 'Teresa H. (fictional)', backup: 'Raúl S. (fictional)' },
  chinchero: { primary: 'Felipe A. (fictional)', backup: 'Lucía V. (fictional)' },
};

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
  const c = summary.community;
  const people = WILLAQ[c.id] ?? { primary: 'Willaq (fictional)', backup: 'Backup (fictional)' };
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
      log(`No confirmation from ${people.primary} within ${DEMO_TIMEOUT_S} s (demo) → escalated to backup ${people.backup}`);
      update({ ...st, status: 'waiting_backup', deadline: Date.now() + DEMO_TIMEOUT_S * 1000 });
    } else {
      log(`No confirmation from backup ${people.backup} either → flag: contact the community authority directly`);
      update({ ...st, status: 'unconfirmed' });
    }
  }, [now]); // eslint-disable-line react-hooks/exhaustive-deps

  function assign() {
    log(`Message for ${summary.date} assigned to Willaq ${people.primary} (backup: ${people.backup})`);
    update({ status: 'waiting_primary', assignedAt: Date.now(), deadline: Date.now() + DEMO_TIMEOUT_S * 1000 });
    setNow(Date.now());
  }
  function confirm() {
    const who = st.status === 'waiting_primary' ? people.primary : people.backup;
    log(`${who} marked the message as received & shared`);
    update({ ...st, status: st.status === 'waiting_primary' ? 'confirmed_primary' : 'confirmed_backup', confirmedAt: Date.now() });
  }
  function reset() {
    log('Willaq demo reset');
    update({ status: 'idle' });
  }

  const remaining = st.deadline ? Math.max(0, Math.ceil((st.deadline - now) / 1000)) : 0;
  const active = st.status === 'waiting_primary' ? 'primary' : st.status === 'waiting_backup' ? 'backup' : null;

  const STATUS = {
    idle: { cls: 'muted', text: 'Not sent yet' },
    waiting_primary: { cls: 'wait', text: `Waiting for ${people.primary} · auto-escalates in ${remaining} s` },
    waiting_backup: { cls: 'wait', text: `Escalated: waiting for backup ${people.backup} · ${remaining} s left` },
    confirmed_primary: { cls: 'ok', text: `Received & shared by ${people.primary}` },
    confirmed_backup: { cls: 'ok', text: `Received & shared by backup ${people.backup}` },
    unconfirmed: { cls: 'bad', text: 'Not confirmed by anyone: contact the community authority directly' },
  }[st.status];

  return (
    <section className="panel col-12" aria-labelledby="willaq-h">
      <h2 id="willaq-h">
        Willaq messengers <Badge type="demoPeople">Fictional demo people</Badge>
      </h2>
      <p className="sub">
        A Willaq (“the one who tells”) is a community messenger who passes the day's message on by voice. If they don't
        confirm in time, it escalates to a backup. Demo timer: {DEMO_TIMEOUT_S} s (a real deployment would use hours). Message hours are {TIME_LABEL}.
      </p>
      <div className="willaq-grid">
        {[
          ['primary', 'Assigned today', people.primary],
          ['backup', 'Backup', people.backup],
        ].map(([role, label, name]) => (
          <div key={role} className={`willaq-card ${active === role ? 'active' : ''}`}>
            <span className="meta">{label}</span>
            <strong>{name}</strong>
            <span className="meta">No phone number stored</span>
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
          <button className="btn" type="button" onClick={assign}>Send {summary.dayOffset === 1 ? "tomorrow's" : "today's"} message to the Willaq</button>
        )}
        {active && (
          <button className="btn" type="button" onClick={confirm}>Mark as received &amp; shared ({active === 'primary' ? people.primary : people.backup})</button>
        )}
        {st.status !== 'idle' && <button className="btn-ghost" type="button" onClick={reset}>Reset demo</button>}
      </div>
      <p className="meta">
        A confirmation proves the message was received and shared, not that everyone understood it. Every step is recorded in
        the audit log.
      </p>
    </section>
  );
}
