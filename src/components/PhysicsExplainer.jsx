import Glossary from './Glossary.jsx';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useLang } from '../i18n/index.jsx';
import { fetchSlope, slopeSpreadFactor } from '../engine/terrain.js';
import { BUBBLES, DEFAULT_SLOPE_DEG, compareHours, countsLine, compareSvg, hourData, runFire, sceneSvg, spreadProbs } from '../lib/explain.js';
import Badge from './Badge.jsx';
import { dec } from '../lib/num.js';
import { posterSvg } from '../lib/poster.js';

const hh = (h) => `${String(h).padStart(2, '0')}:00`;
const STEPS = 5;

/** Renders the 1080×1350 poster (same SVG as the Telegram PNG) to a PNG file in the browser. */
function downloadPoster(summary, cmp, lang) {
  const svg = posterSvg(summary, cmp, lang);
  const url = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml' }));
  const img = new Image();
  img.onload = () => {
    const c = document.createElement('canvas');
    c.width = 1080; c.height = 1350;
    c.getContext('2d').drawImage(img, 0, 0);
    URL.revokeObjectURL(url);
    c.toBlob((b) => {
      const a = document.createElement('a');
      a.href = URL.createObjectURL(b);
      a.download = `nina-willay-${summary.community.id}-${summary.date}.png`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 2000);
    }, 'image/png');
  };
  img.src = url;
}

function useReducedMotion() {
  const [reduce, setReduce] = useState(() => typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches);
  useEffect(() => {
    const m = window.matchMedia?.('(prefers-reduced-motion: reduce)');
    if (!m) return undefined;
    const on = () => setReduce(m.matches);
    m.addEventListener?.('change', on);
    return () => m.removeEventListener?.('change', on);
  }, []);
  return reduce;
}

/**
 * "Why is the afternoon dangerous?" — a valley cross-section drawn one step at a time with today's real
 * hourly numbers (same as Today): sun, upslope wind (real gust), humidity (real RH), grass dryness (Fosberg EMC),
 * and an ILLUSTRATIVE seeded fire automaton using McArthur's slope rule [S30].
 */
export default function PhysicsExplainer({ summary, simple = false, initialHour = null, full = false }) {
  const { t, lang } = useLang();
  const reduce = useReducedMotion();
  const hours = summary.hours ?? [];
  const date = summary.date;
  const available = useMemo(() => Array.from({ length: 13 }, (_, i) => 6 + i).filter((h) => hourData(hours, date, h)), [hours, date]);
  const startHour = initialHour != null && available.includes(initialHour) ? initialHour : available.includes(14) ? 14 : available.at(-1);
  const [hour, setHour] = useState(startHour);
  const [step, setStep] = useState(1);
  const [auto, setAuto] = useState(() => !reduce && !full); // auto-play once on open; on /explica the scroll drives the steps
  const [tick, setTick] = useState(null);
  const [bubble, setBubble] = useState(null);
  const [compare, setCompare] = useState(() => Boolean(reduce)); // reduced motion: show the comparison straight away
  useEffect(() => { setHour(startHour); setStep(1); setCompare(Boolean(reduce)); setAuto(!reduce && !full); }, [summary.community.id, date]); // eslint-disable-line react-hooks/exhaustive-deps

  const [slope, setSlope] = useState({ status: 'loading' });
  useEffect(() => {
    let alive = true;
    setSlope({ status: 'loading' });
    fetchSlope(summary.community.lat, summary.community.lon)
      .then((s) => alive && setSlope({ status: 'ok', ...s }))
      .catch(() => alive && setSlope({ status: 'error' }));
    return () => { alive = false; };
  }, [summary.community.lat, summary.community.lon]);
  const slopeDeg = slope.status === 'ok' && Number.isFinite(slope.slope) ? slope.slope : DEFAULT_SLOPE_DEG;

  const d = hour != null ? hourData(hours, date, hour) : null;
  const fire = useMemo(() => (d ? runFire(spreadProbs(d, slopeDeg)) : null), [d?.emc, d?.gust, slopeDeg]); // eslint-disable-line react-hooks/exhaustive-deps

  // Auto-play the steps (off under reduced motion), then animate the fire frames in step 5.
  const timer = useRef(null);
  useEffect(() => {
    clearTimeout(timer.current);
    if (!auto || reduce) return undefined;
    if (step < STEPS) timer.current = setTimeout(() => setStep((s) => s + 1), 3200);
    else timer.current = setTimeout(() => { setAuto(false); setCompare(true); }, 4000); // end: 06:00 vs 14:00
    return () => clearTimeout(timer.current);
  }, [auto, step, reduce]);
  useEffect(() => {
    if (step !== STEPS || !fire || reduce) { setTick(null); return undefined; }
    setTick(0);
    const id = setInterval(() => setTick((k) => (k == null || k >= fire.frames.length - 1 ? (clearInterval(id), fire.frames.length - 1) : k + 1)), 280);
    return () => clearInterval(id);
  }, [step, fire, reduce]);

  // Scrollytelling on /explica: each caption activates its step as it crosses the middle of the viewport.
  const stepRefs = useRef([]);
  useEffect(() => {
    if (!full || typeof IntersectionObserver === 'undefined') return undefined;
    const io = new IntersectionObserver((entries) => {
      for (const e of entries) {
        if (!e.isIntersecting) continue;
        const n = Number(e.target.dataset.step);
        setAuto(false);
        setStep(n);
        if (n === STEPS) setTimeout(() => setCompare(true), reduce ? 0 : 2200);
      }
    }, { rootMargin: '-45% 0px -45% 0px' });
    stepRefs.current.forEach((el) => el && io.observe(el));
    return () => io.disconnect();
  }, [full, reduce]);

  const cmp = useMemo(() => (compare ? compareHours(hours, date, slopeDeg, 6, 14) : null), [compare, hours, date, slopeDeg]);
  if (!d) return <section className="panel col-12 physics"><p className="meta">{t('phys.noData')}</p></section>;

  const frame = fire ? fire.frames[tick ?? fire.frames.length - 1] : null;
  const svg = sceneSvg(d, step, { lang, fire: frame, slopeDeg });
  const caption = t(`phys.step${step}`, { gust: d.gust, rh: d.rh, emc: d.emc, burned: fire?.burned ?? 0, total: fire?.total ?? 0, x: dec(slopeSpreadFactor(slopeDeg), 1, lang), deg: slopeDeg.toFixed(0) });
  const onScene = (e) => {
    const part = e.target.closest?.('[data-part]')?.getAttribute('data-part');
    setBubble(part ? BUBBLES[lang === 'en' ? 'en' : 'es'][part] : null);
  };
  return (
    <section className={`panel col-12 physics${simple ? ' physics-simple' : ''}${full ? ' physics-full' : ''}`} aria-labelledby="phys-h">
      <h2 id="phys-h">{t('phys.title')} <Badge type="experimental">{t('phys.badge')}</Badge></h2>
      <Glossary terms={['emc']} />

      <div className="phys-stage">
      <label className="phys-slider">
        <span>{t('phys.hour')}: <strong>{hh(hour)}</strong></span>
        <input type="range" min="6" max="18" step="1" list="phys-ticks" value={hour} onChange={(e) => { const v = Number(e.target.value); if (available.includes(v)) setHour(v); }} aria-valuetext={hh(hour)} />
        <datalist id="phys-ticks">{Array.from({ length: 13 }, (_, i) => <option key={i} value={6 + i} />)}</datalist>
      </label>
      <div className="phys-jumps" role="group" aria-label={t('phys.hour')}>
        {[[6, t('phys.jumpDawn')], [14, t('phys.jumpPeak')]].map(([h, label]) => (
          <button key={h} type="button" className="btn-ghost phys-jump" aria-pressed={hour === h} disabled={!available.includes(h)} onClick={() => setHour(h)}><span className="mono">{hh(h)}</span> {label}</button>
        ))}
      </div>

      <p className="phys-big" aria-live="polite">{t(`phys.big${step}`)}</p>
      <div
        className="phys-scene"
        data-step={step}
        style={{ '--gust-dur': `${Math.max(0.35, Math.min(2.4, 24 / Math.max(1, d.gust || 1))).toFixed(2)}s` }}
        role="img"
        aria-label={t('phys.sceneAlt', { hour: hh(hour), gust: d.gust, rh: d.rh })}
        onClick={onScene}
        // Built by src/lib/explain.js from numbers only (all text escaped); the same SVG feeds the Telegram PNG.
        dangerouslySetInnerHTML={{ __html: svg }}
      />
      {bubble && (
        <p className="phys-bubble" role="status">
          {bubble} <button type="button" className="btn-ghost" onClick={() => setBubble(null)}>{t('phys.closeBubble')}</button>
        </p>
      )}
      </div>
      <p className="phys-tap meta">{t('phys.tapHint')}</p>
      {full && (
        <ol className="phys-scrolly" aria-label={t('phys.stepsLabel')}>
          {Array.from({ length: STEPS }, (_, i) => i + 1).map((n) => (
            <li key={n} data-step={n} ref={(el) => { stepRefs.current[n - 1] = el; }} className={n === step ? 'active' : ''}>{t(`phys.big${n}`)}</li>
          ))}
        </ol>
      )}

      <div className="phys-steps" role="group" aria-label={t('phys.stepsLabel')}>
        <button type="button" className="btn-ghost" onClick={() => { setAuto(false); setStep((s) => Math.max(1, s - 1)); }} disabled={step === 1}>{t('phys.back')}</button>
        <span className="phys-step-count">{t('phys.stepN', { n: step, total: STEPS })}</span>
        <button type="button" className="btn" onClick={() => { setAuto(false); setStep((s) => Math.min(STEPS, s + 1)); }} disabled={step === STEPS}>{t('phys.next')}</button>
        {!reduce && <button type="button" className="btn-ghost" onClick={() => { setStep(1); setAuto(true); }}>{t('phys.auto')}</button>}
      </div>
      <p className="phys-caption" aria-live="polite">{caption}</p>

      <button type="button" className="btn phys-compare-btn" onClick={() => setCompare((v) => !v)} aria-expanded={compare}>{t('phys.compare')}</button>
      {cmp && (
        <div className="phys-compare">
          <div role="img" aria-label={t('phys.compareAlt', { a: cmp.a.burned, b: cmp.b.burned, total: cmp.total })} dangerouslySetInnerHTML={{ __html: compareSvg(cmp, { lang, community: summary.community.name, date }) }} />
          <p className="phys-big">{t('phys.bigCompare')}</p>
          <p><strong>{countsLine(cmp, lang)}</strong></p>
          <p className="meta">{t('phys.compareText')}</p>
        </div>
      )}

      {full && (
        <button type="button" className="btn phys-download" onClick={() => downloadPoster(summary, compareHours(hours, date, slopeDeg, 6, 14), lang)}>{t('phys.download')}</button>
      )}

      <p className="meta">
        {slope.status === 'ok' ? t('phys.slopeUsed', { deg: slopeDeg.toFixed(0) }) : slope.status === 'error' ? t('phys.slopeDefault', { deg: DEFAULT_SLOPE_DEG }) : t('phys.slopeLoading')}
        {' '}{t('phys.model')}
      </p>
      <p className="meta">{t('phys.sources')}</p>
    </section>
  );
}
