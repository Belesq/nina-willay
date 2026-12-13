import { useEffect, useRef, useState } from 'react';
import { runCycle } from '../engine/index.js';
import { appendLog } from '../lib/auditLog.js';
import { useLang } from '../i18n/index.jsx';
import Badge from './Badge.jsx';
import { fmtTime } from '../engine/time.js';
import { readAutoRun, saveAutoRun, shouldAutoRun } from '../lib/autoCycle.js';

const STEP_DELAY = 700;
const ICON = { ok: '✓', warn: '!', info: 'i' };

export default function CycleRunner({ community, onDone, verifierContext, runOnMount = false }) {
  const { t, lang } = useLang();
  const [steps, setSteps] = useState([]);
  const [running, setRunning] = useState(false);
  const [error, setError] = useState(null);
  const runId = useRef(0);
  const [autoRun, setAutoRun] = useState(() => {
    const last = readAutoRun();
    return shouldAutoRun(last) ? null : last;
  });
  const [autoRunning, setAutoRunning] = useState(false);

  // quiet = re-render the same cycle in another language: no animation, no new log entry.
  // quiet = same cycle in another language; auto = the first opening of the day. Returns true on success.
  async function run({ quiet = false, auto = false } = {}) {
    const id = ++runId.current;
    setRunning(true);
    setError(null);
    shownLang.current = lang;
    if (!quiet) {
      setSteps([]);
      appendLog({ type: 'cycle_started', community: community.name, text: t(auto ? 'cycle.logAuto' : 'cycle.logStarted', { name: community.name }) });
    }
    try {
      const all = await runCycle(community, { ...verifierContext, lang });
      if (quiet) {
        if (id === runId.current) setSteps(all);
        return true;
      }
      const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
      for (const s of all) {
        if (id !== runId.current) return false;
        if (!reduce) await new Promise((r) => setTimeout(r, STEP_DELAY));
        setSteps((prev) => [...prev, s]);
      }
      const last = all[all.length - 1];
      appendLog({ type: 'cycle_completed', community: community.name, text: t('cycle.logCompleted', { text: last?.text ?? '' }) });
      onDone?.();
      return true;
    } catch (e) {
      setError(e.message || 'Cycle failed');
      if (!quiet) appendLog({ type: 'cycle_failed', community: community.name, text: t('cycle.logFailed', { error: e.message }) });
      return false;
    } finally {
      if (id === runId.current) setRunning(false);
    }
  }

  // Automatic run: once per Cusco calendar day, the first time the app is opened (not a scheduled job).
  // Waits up to 4 s for the satellite data so the Verifier step is included. Skipped offline; the day is only
  // marked as done after a successful run, so a failed or offline opening tries again next time.
  const autoStarted = useRef(false);
  useEffect(() => {
    if (autoStarted.current || (typeof navigator !== 'undefined' && navigator.onLine === false)) return undefined;
    // Daily run: not yet today (another tab or community may have run it). A temporary "My location" point runs
    // once when chosen, but does not count as the day's automatic run.
    const daily = !autoRun && !community.temporary && shouldAutoRun(readAutoRun());
    if (!daily && !runOnMount) return undefined;
    const start = async () => {
      if (autoStarted.current) return;
      autoStarted.current = true;
      if (daily) setAutoRunning(true);
      const ok = await run({ auto: daily });
      setAutoRunning(false);
      if (ok && daily) setAutoRun(saveAutoRun(community.name));
    };
    if (verifierContext) {
      start();
      return undefined;
    }
    const timer = setTimeout(start, 4000);
    return () => clearTimeout(timer);
  }, [verifierContext]); // eslint-disable-line react-hooks/exhaustive-deps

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
      {autoRunning && <p className="meta" role="status">{t('cycle.autoRunning')}</p>}
      {autoRun && !autoRunning && (
        <p className="meta auto-note" role="status">
          {t('cycle.autoDone', { time: fmtTime(autoRun.at), name: autoRun.community })}
        </p>
      )}
      <p className="meta">{t('cycle.autoHonest')}</p>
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
