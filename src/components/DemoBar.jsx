import { useEffect, useState } from 'react';
import { useLang } from '../i18n/index.jsx';

// /demo: steps through the exact video sequence with a big "Next" button. Not in the navigation.
export const DEMO_STEPS = [
  { url: '/#about', anchor: 'weeks-h', k: 'headlines' },
  { url: '/explica?c=calca&season=1&h=14', anchor: 'phys-h', k: 'explain' },
  { url: '/#today', anchor: null, k: 'today' },
  { url: '/#communicate', anchor: 'tglive-h', k: 'willaq' },
  { url: '/#today', anchor: 'trust-h', k: 'yesterday' },
  { url: '/#map', anchor: null, k: 'map' },
];
const KEY = 'ninawillay.demo.step';

export const demoActive = () => {
  try {
    return window.location.pathname.replace(/\/+$/, '') === '/demo' || sessionStorage.getItem(KEY) != null;
  } catch {
    return false;
  }
};

function reveal(anchor) {
  const target = document.getElementById(anchor);
  const group = target?.closest('details');
  if (group) group.open = true;
  target?.scrollIntoView({ block: 'start' });
}

function show(step) {
  const s = DEMO_STEPS[step];
  const target = new URL(s.url, window.location.origin);
  const same = target.pathname === window.location.pathname && target.search === window.location.search;
  if (same) {
    if (window.location.hash !== target.hash) window.location.hash = target.hash;
  } else {
    // Keep the language the walkthrough started in (/explica would otherwise default to Spanish).
    try { localStorage.setItem('ninawillay.lang.v1', document.documentElement.lang === 'es' ? 'es' : 'en'); } catch { /* private mode */ }
    window.location.assign(s.url);
    return;
  }
  setTimeout(() => (s.anchor ? reveal(s.anchor) : window.scrollTo(0, 0)), 900);
}

export default function DemoBar() {
  const { t } = useLang();
  const [step, setStep] = useState(() => {
    if (window.location.pathname.replace(/\/+$/, '') === '/demo') return -1;
    return Number(sessionStorage.getItem(KEY) ?? 0);
  });
  useEffect(() => {
    if (step === -1) { sessionStorage.setItem(KEY, '0'); setStep(0); show(0); return undefined; }
    const s = DEMO_STEPS[step];
    if (!s) return undefined;
    // After a full page load, scroll to this step's part once it has rendered.
    const id = setTimeout(() => (s.anchor ? reveal(s.anchor) : null), 2500);
    return () => clearTimeout(id);
  }, [step]);
  if (step < 0 || !DEMO_STEPS[step]) return null;
  const go = (n) => { sessionStorage.setItem(KEY, String(n)); setStep(n); show(n); };
  const exit = () => { sessionStorage.removeItem(KEY); window.location.assign('/'); };
  return (
    <div className="demo-bar" role="region" aria-label={t('demo.label')}>
      <span className="demo-step">{step + 1}/{DEMO_STEPS.length} · {t(`demo.s.${DEMO_STEPS[step].k}`)}</span>
      <span className="demo-actions">
        {step > 0 && <button type="button" className="btn-ghost" onClick={() => go(step - 1)}>←</button>}
        {step < DEMO_STEPS.length - 1 ? <button type="button" className="btn demo-next" onClick={() => go(step + 1)}>{t('demo.next')}</button> : <button type="button" className="btn demo-next" onClick={exit}>{t('demo.end')}</button>}
        <button type="button" className="btn-ghost" onClick={exit} aria-label={t('demo.exit')}>✕</button>
      </span>
    </div>
  );
}
