import { useCallback, useEffect, useRef, useState } from 'react';

const STEP_MS = 6500;
const STOPS = [
  { tab: 'about', sel: '.why', title: 'Why this exists', text: 'Out-of-control agricultural burns cause most forest fires in Peru. Every dry season it makes headlines, then it is forgotten. Nina Willay works before ignition.' },
  { tab: 'today', sel: 'section:has(#cycle-h)', title: 'Run the daily cycle', text: 'One button runs four rule-based steps: Forecaster, Verifier, Critic, Communicator. No AI model, so the rules can be read and checked.' },
  { tab: 'today', sel: 'section:has(#chart-h)', title: 'Hourly indicator', text: 'Real Open-Meteo weather becomes an experimental 0–100 indicator. Green bands are lower relative risk hours. It is not a fire probability.' },
  { tab: 'today', sel: 'section:has(#card-h)', title: 'Explanation card', text: 'Status, the variables behind it, why, uncertainty, the source and the fetch time, plus three preventive steps.' },
  { tab: 'communicate', sel: 'section:has(#msg-h), section:has(#phone-h)', title: 'Messages and phone', text: 'A ~30 s radio script (EN/ES), an SMS and a simulated voice call built from short audio fragments. Quechua audio needs a native speaker.' },
  { tab: 'communicate', sel: 'section:has(#willaq-h)', title: 'Willaq messengers', text: 'A local messenger confirms the warning was delivered. With no confirmation in time, it escalates to a backup. Demo people only.' },
  { tab: 'map', sel: 'section:has(#map-h), section:has(#sat-h)', title: 'Declare a burn, cross-check satellites', text: 'Click the map to declare a planned burn. Satellite hotspots are checked against declarations (2 km, inside the window). A hotspot is not a confirmed fire, and nobody is blamed.' },
  { tab: 'map', sel: 'section:has(#bayes-h)', title: 'Bayesian reasoning', text: 'How much should a declaration change what we believe? Move the sliders: the assumptions are illustrative, not calibrated.' },
  { tab: 'about', sel: 'article:has(#cdy-h), section:has(#check-h)', title: 'What it cannot do yet', text: 'Honest limits: unvalidated weights (a first check found the indicator too broad), approximate locations, no shared database, no real Quechua audio yet. Read this before trusting it.' },
];

export default function Tour({ setTab }) {
  const [step, setStep] = useState(-1);
  const [paused, setPaused] = useState(false);
  const [targetReady, setTargetReady] = useState(true);
  const marked = useRef([]);
  const reduce = typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

  const clear = () => {
    marked.current.forEach((el) => el.classList.remove('tour-focus'));
    marked.current = [];
  };

  const stop = useCallback(() => {
    clear();
    setStep(-1);
    setPaused(false);
    setTargetReady(true);
  }, []);

  const go = useCallback((index) => {
    if (index < 0) return;
    if (index >= STOPS.length) {
      stop();
      return;
    }
    setStep(index);
  }, [stop]);

  useEffect(() => {
    if (step < 0) return undefined;

    clear();
    setTargetReady(false);
    setTab?.(STOPS[step].tab);

    // Only elements in the visible tab count (hidden tabs stay mounted).
    const focusTarget = () => {
      const els = [...document.querySelectorAll(STOPS[step].sel)].filter((el) => el.offsetParent !== null);
      if (!els.length) return false;

      els.forEach((el) => el.classList.add('tour-focus'));
      marked.current = els;
      els[0].scrollIntoView({
        behavior: reduce ? 'auto' : 'smooth',
        block: els[0].offsetHeight > window.innerHeight * 0.7 ? 'start' : 'center',
      });
      setTargetReady(true);
      return true;
    };

    let observer = null;
    const start = setTimeout(() => {
      if (focusTarget()) return;
      observer = new MutationObserver(() => {
        if (focusTarget()) observer.disconnect();
      });
      observer.observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['hidden'] });
    }, 80);
    return () => {
      clearTimeout(start);
      observer?.disconnect();
      clear();
    };
  }, [step, reduce, setTab]);

  useEffect(() => {
    if (step < 0 || paused || !targetReady || reduce) return undefined;
    const timer = setTimeout(() => go(step + 1), STEP_MS);
    return () => clearTimeout(timer);
  }, [step, paused, targetReady, reduce, go]);

  useEffect(() => {
    if (step < 0) return undefined;
    const onKey = (event) => {
      if (event.target.closest?.('[role="tablist"], input, select, textarea')) return;
      if (event.key === 'Escape') stop();
      if (event.key === 'ArrowRight') go(step + 1);
      if (event.key === 'ArrowLeft') go(step - 1);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [step, go, stop]);

  useEffect(() => clear, []);

  if (step < 0) {
    return (
      <button type="button" className="btn tour-start" onClick={() => { setPaused(false); go(0); }}>
        ▶ 60-second tour
      </button>
    );
  }

  const current = STOPS[step];
  const progress = ((step + 1) / STOPS.length) * 100;
  const status = !targetReady
    ? 'This section is still loading. The tour will keep this step here.'
    : paused
      ? 'Paused'
      : reduce
        ? 'Use Next to continue'
        : 'Moving to the next step automatically';

  return (
    <div className="tour-box" role="dialog" aria-modal="false" aria-labelledby="tour-title" aria-live="polite">
      <div className="tour-header">
        <span className="tour-kicker">Nina Willay · Guided tour</span>
        <button type="button" className="tour-close" onClick={stop} aria-label="Close the tour">×</button>
      </div>
      <div className="tour-progress" role="progressbar" aria-label="Tour progress" aria-valuemin="1" aria-valuemax={STOPS.length} aria-valuenow={step + 1} aria-valuetext={`Step ${step + 1} of ${STOPS.length}`}>
        <span style={{ width: `${progress}%` }} />
      </div>
      <div className="tour-meta">
        <span className="tour-step-count">Step {String(step + 1).padStart(2, '0')} <span>of {String(STOPS.length).padStart(2, '0')}</span></span>
        <span className="tour-status">{status}</span>
      </div>
      <h3 id="tour-title">{current.title}</h3>
      <p className="tour-copy">{current.text}</p>
      {!targetReady && <p className="tour-loading" role="status">You can continue now. This step will not be skipped.</p>}
      <div className="tour-controls">
        <button type="button" className="btn-ghost" onClick={() => go(step - 1)} disabled={step === 0}>Back</button>
        <button type="button" className="btn-ghost" onClick={() => setPaused((value) => !value)} disabled={!targetReady || reduce}>{paused ? 'Resume' : 'Pause'}</button>
        <button type="button" className="btn tour-next" onClick={() => go(step + 1)}>{step === STOPS.length - 1 ? 'Finish tour' : 'Next step'} <span aria-hidden="true">→</span></button>
      </div>
    </div>
  );
}
