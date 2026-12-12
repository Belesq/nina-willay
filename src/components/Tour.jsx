import { useCallback, useEffect, useRef, useState } from 'react';

// 60-second guided tour: highlights one part of the dashboard at a time (9 stops × ~6.5 s).
// Targets are CSS selectors; a stop whose target is missing (e.g. weather not loaded) is skipped.
const STEP_MS = 6500;
const STOPS = [
  { sel: '.why', title: 'Why this exists', text: 'Out-of-control agricultural burns cause most forest fires in Peru. Every dry season it makes headlines, then it is forgotten. Nina Willay works before ignition.' },
  { sel: 'section:has(#cycle-h)', title: 'Run the daily cycle', text: 'One button runs four rule-based steps: Forecaster, Verifier, Critic, Communicator. No AI model, so the rules can be read and checked.' },
  { sel: 'section:has(#chart-h)', title: 'Hourly indicator', text: 'Real Open-Meteo weather becomes an experimental 0–100 indicator. Green bands are lower relative risk hours. It is not a fire probability.' },
  { sel: 'section:has(#card-h)', title: 'Explanation card', text: 'Status, the variables behind it, why, uncertainty, the source and the fetch time, plus three preventive steps.' },
  { sel: 'section:has(#msg-h), section:has(#phone-h)', title: 'Messages and phone', text: 'A ~30 s radio script (EN/ES), an SMS and a simulated voice call built from short audio fragments. Quechua audio needs a native speaker.' },
  { sel: 'section:has(#willaq-h)', title: 'Willaq messengers', text: 'A local messenger confirms the warning was delivered. With no confirmation in time, it escalates to a backup. Demo people only.' },
  { sel: 'section:has(#community-h), section:has(#sat-h)', title: 'Declare a burn, cross-check satellites', text: 'Click the map to declare a planned burn. Satellite hotspots are checked against declarations (2 km, inside the window). A hotspot is not a confirmed fire, and nobody is blamed.' },
  { sel: 'section:has(#bayes-h)', title: 'Bayesian reasoning', text: 'How much should a declaration change what we believe? Move the sliders: the assumptions are illustrative, not calibrated.' },
  { sel: '.nav a[href="#/cannot-do-yet"]', title: 'What it cannot do yet', text: 'Honest limits: unvalidated weights, approximate locations, no shared database, no real Quechua audio yet. Read this page before trusting it.' },
];

export default function Tour() {
  const [step, setStep] = useState(-1);
  const [paused, setPaused] = useState(false);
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
  }, []);

  // Find the next stop (in direction dir) whose target exists on the page.
  const go = useCallback((from, dir) => {
    for (let i = from; i >= 0 && i < STOPS.length; i += dir) {
      if (document.querySelector(STOPS[i].sel)) return setStep(i);
    }
    if (dir > 0) stop();
  }, [stop]);

  useEffect(() => {
    if (step < 0) return undefined;
    clear();
    const els = [...document.querySelectorAll(STOPS[step].sel)];
    els.forEach((el) => el.classList.add('tour-focus'));
    marked.current = els;
    els[0]?.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: els[0].offsetHeight > window.innerHeight * 0.7 ? 'start' : 'center' });
    if (paused) return undefined;
    const t = setTimeout(() => go(step + 1, 1), STEP_MS);
    return () => clearTimeout(t);
  }, [step, paused, go, reduce]);

  useEffect(() => {
    if (step < 0) return undefined;
    const onKey = (e) => {
      if (e.key === 'Escape') stop();
      if (e.key === 'ArrowRight') go(step + 1, 1);
      if (e.key === 'ArrowLeft') go(step - 1, -1);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [step, go, stop]);

  useEffect(() => clear, []);

  if (step < 0) {
    return (
      <button type="button" className="btn tour-start" onClick={() => { setPaused(false); go(0, 1); }}>
        ▶ 60-second tour
      </button>
    );
  }
  const s = STOPS[step];
  return (
    <div className="tour-box" role="dialog" aria-modal="false" aria-labelledby="tour-title" aria-live="polite">
      <div className="tour-progress" aria-hidden="true">
        <span key={`${step}-${paused}`} style={{ animationDuration: `${STEP_MS}ms`, animationPlayState: paused ? 'paused' : 'running' }} />
      </div>
      <p className="meta">Step {step + 1} of {STOPS.length}</p>
      <h3 id="tour-title">{s.title}</h3>
      <p>{s.text}</p>
      <div className="row">
        <button type="button" className="btn-ghost" onClick={() => go(step - 1, -1)} disabled={step === 0}>Back</button>
        <button type="button" className="btn-ghost" onClick={() => setPaused((p) => !p)}>{paused ? 'Resume' : 'Pause'}</button>
        <button type="button" className="btn-ghost" onClick={() => go(step + 1, 1)}>{step === STOPS.length - 1 ? 'Finish' : 'Next'}</button>
        <button type="button" className="btn-ghost" onClick={stop} aria-label="Close the tour">✕</button>
      </div>
    </div>
  );
}
