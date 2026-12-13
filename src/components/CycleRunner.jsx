import { useEffect, useRef, useState } from 'react';
import { runCycle } from '../engine/index.js';
import { appendLog } from '../lib/auditLog.js';
import { useLang } from '../i18n/index.jsx';
import Badge from './Badge.jsx';

const STEP_DELAY = 700;
const ICON = { ok: '✓', warn: '!', info: 'i' };

export default function CycleRunner({ community, onDone, verifierContext }) {
  const { t, lang } = useLang();
  const [steps, setSteps] = useState([]);
  const [running, setRunning] = useState(false);
  const [error, setError] = useState(null);
  const runId = useRef(0);

  // quiet = re-render the same cycle in another language: no animation, no new log entry.
  async function run({ quiet = false } = {}) {
    const id = ++runId.current;
    setRunning(true);
    setError(null);
    shownLang.current = lang;
    if (!quiet) {
      setSteps([]);
      appendLog({ type: 'cycle_started', community: community.name, text: t('cycle.logStarted', { name: community.name }) });
    }
    try {
      const all = await runCycle(community, { ...verifierContext, lang });
      if (quiet) {
        if (id === runId.current) setSteps(all);
        return;
      }
      const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
      for (const s of all) {
        if (id !== runId.current) return;
        if (!reduce) await new Promise((r) => setTimeout(r, STEP_DELAY));
        setSteps((prev) => [...prev, s]);
      }
      const last = all[all.length - 1];
      appendLog({ type: 'cycle_completed', community: community.name, text: t('cycle.logCompleted', { text: last?.text ?? '' }) });
      onDone?.();
    } catch (e) {
      setError(e.message || 'Cycle failed');
      if (!quiet) appendLog({ type: 'cycle_failed', community: community.name, text: t('cycle.logFailed', { error: e.message }) });
    } finally {
      if (id === runId.current) setRunning(false);
    }
  }

  // Steps are written in the language of the run. If the language changes (even during a run),
  // re-render the same cycle in the new language once nothing is running.
  const shownLang = useRef(lang);
  useEffect(() => {
    if (running || shownLang.current === lang) return;
    shownLang.current = lang;
    if (steps.length) run({ quiet: true });
  }, [lang, running]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <section className="panel col-12" aria-labelledby="cycle-h">
      <h2 id="cycle-h">
        {t('cycle.title')} <Badge type="experimental">{t('cycle.badge')}</Badge>
      </h2>
      <p className="sub">{t('cycle.sub', { tz: t('time') })}</p>
      <button className="btn" type="button" onClick={() => run()} disabled={running}>
        {running ? t('cycle.running') : t('cycle.run', { name: community.name })}
      </button>
      {error && (
        <p className="error" role="alert">{t('cycle.error', { error })}</p>
      )}
      <ol className="steps" aria-live="polite">
        {steps.map((s, i) => (
          <li key={i} className={`step ${s.status}`}>
            <span className="agent">
              <span aria-hidden="true">{ICON[s.status] ?? '•'} </span>
              {t(`cycle.agent.${s.agent}`)}
            </span>
            <span>{s.text}</span>
          </li>
        ))}
      </ol>
    </section>
  );
}
