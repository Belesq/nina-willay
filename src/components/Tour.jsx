import { useCallback, useEffect, useRef, useState } from 'react';
import { useLang } from '../i18n/index.jsx';

const STEP_MS = 6500;
// Where each stop points; the title and text come from the dictionary (tour.stops, same order).
const STOPS = [
  { tab: 'about', sel: '.why' },
  { tab: 'today', sel: '.mode-switch' },
  { tab: 'today', sel: '.today-headline, section:has(#chart-h)' },
  { tab: 'today', sel: '.prob-panel, section:has(#ind-h)' },
  { tab: 'communicate', sel: 'section:has(#msg-h), section:has(#phone-h)' },
  { tab: 'communicate', sel: 'section:has(#tglive-h)' },
  { tab: 'communicate', sel: 'section:has(#willaq-h)' },
  { tab: 'map', sel: 'section:has(#map-h), .firms-live' },
  { tab: 'map', sel: '.point-hint, .point-panel' },
  { tab: 'about', sel: 'article:has(#cdy-h), section:has(#check-h)' },
];

export default function Tour({ setTab }) {
  const { t } = useLang();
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
        // On phones the tour card sits at the bottom, so put the highlighted part at the top of the screen.
        block: window.innerWidth <= 520 || els[0].offsetHeight > window.innerHeight * 0.7 ? 'start' : 'center',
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
        {t('tour.start')}
      </button>
    );
  }

  const current = t('tour.stops')[step];
  const progress = ((step + 1) / STOPS.length) * 100;
  const status = !targetReady
    ? t('tour.loading')
    : paused
      ? t('tour.paused')
      : reduce
        ? t('tour.useNext')
        : t('tour.auto');

  return (
    <div className="tour-box" role="dialog" aria-modal="false" aria-labelledby="tour-title" aria-live="polite">
      <div className="tour-header">
        <span className="tour-kicker">{t('tour.kicker')}</span>
        <button type="button" className="tour-close" onClick={stop} aria-label={t('tour.close')}>×</button>
      </div>
      <div className="tour-progress" role="progressbar" aria-label={t('tour.progress')} aria-valuemin="1" aria-valuemax={STOPS.length} aria-valuenow={step + 1} aria-valuetext={t('tour.stepOf', { n: step + 1, total: STOPS.length })}>
        <span style={{ width: `${progress}%` }} />
      </div>
      <div className="tour-meta">
        <span className="tour-step-count">{t('tour.step')} {String(step + 1).padStart(2, '0')} <span>{t('tour.of')} {String(STOPS.length).padStart(2, '0')}</span></span>
        <span className="tour-status">{status}</span>
      </div>
      <h3 id="tour-title">{current.title}</h3>
      <p className="tour-copy">{current.text}</p>
      {!targetReady && <p className="tour-loading" role="status">{t('tour.canContinue')}</p>}
      <div className="tour-controls">
        <button type="button" className="btn-ghost" onClick={() => go(step - 1)} disabled={step === 0}>{t('tour.back')}</button>
        <button type="button" className="btn-ghost" onClick={() => setPaused((value) => !value)} disabled={!targetReady || reduce}>{paused ? t('tour.resume') : t('tour.pause')}</button>
        <button type="button" className="btn tour-next" onClick={() => go(step + 1)}>{step === STOPS.length - 1 ? t('tour.finish') : t('tour.next')} <span aria-hidden="true">→</span></button>
      </div>
    </div>
  );
}
