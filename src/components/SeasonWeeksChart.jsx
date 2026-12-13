import { useEffect, useRef, useState } from 'react';
import data from '../data/season_weeks.json';
import { rich, useLang } from '../i18n/index.jsx';
import Badge from './Badge.jsx';

// "After the headlines": FIRMS replay detections per week, with weekly rain at Calca as a second, aligned strip.
// Two plots that share the x axis (no dual y axis). Numbers come from scripts/backtest.mjs.
const W = 520, L = 40, R = 12, TOP = 42, H1 = 150, GAP = 34, H2 = 60, BOTTOM = 28;
const H = TOP + H1 + GAP + H2 + BOTTOM;
const RAINS_FROM = '2026-10-19';

export default function SeasonWeeksChart() {
  const { t, lang } = useLang();
  const [hover, setHover] = useState(null);
  const weeks = data.weeks;
  const n = weeks.length;
  const step = (W - L - R) / n;
  const bw = Math.max(4, step - 4);
  const maxH = Math.max(...weeks.map((w) => w.hotspots));
  const maxR = Math.max(...weeks.map((w) => w.rainCalcaMm));
  const yH = (v) => TOP + H1 - (v / maxH) * H1;
  const y2 = TOP + H1 + GAP;
  const yR = (v) => y2 + H2 - (v / maxR) * H2;
  const x = (i) => L + i * step + (step - bw) / 2;
  const rainsIdx = weeks.findIndex((w) => w.week === RAINS_FROM);
  const peak = weeks.reduce((b, w, i) => (w.hotspots > weeks[b].hotspots ? i : b), 0);
  const fmt = (ymd) => new Intl.DateTimeFormat(lang === 'es' ? 'es-PE' : 'en-GB', { day: 'numeric', month: 'short', timeZone: 'UTC' }).format(new Date(`${ymd}T12:00:00Z`));
  // First tick shows the period start (1 Sep); then one tick per new month, skipping one too close to the previous tick.
  const monthTicks = [{ i: 0, label: data.period.start }];
  weeks.forEach((w, i) => { if (i > 0 && w.week.slice(5, 7) !== weeks[i - 1].week.slice(5, 7) && i - monthTicks[monthTicks.length - 1].i >= 2) monthTicks.push({ i, label: w.week }); });
  const bar = (i, y, base, cls, label) => (
    <rect key={`${cls}-${i}`} className={cls} style={{ '--i': i }} x={x(i)} y={Math.min(y, base - 1)} width={bw} height={Math.max(1, base - y)} rx="2"
      onMouseEnter={() => setHover(i)} onMouseLeave={() => setHover(null)} onFocus={() => setHover(i)} onBlur={() => setHover(null)} tabIndex={-1}>
      <title>{label}</title>
    </rect>
  );
  // Scrollytelling: the bars grow in, week by week, when the chart enters the viewport (CSS; off with reduced motion).
  const chartRef = useRef(null);
  const [seen, setSeen] = useState(false);
  useEffect(() => {
    const el = chartRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') { setSeen(true); return undefined; }
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setSeen(true); io.disconnect(); } }, { threshold: 0.35 });
    io.observe(el);
    return () => io.disconnect();
  }, []);
  const tip = (w) => t('weeks.tip', { week: fmt(w.week), n: w.hotspots, mm: w.rainCalcaMm });
  return (
    <section className="panel col-12" aria-labelledby="weeks-h">
      <h2 id="weeks-h">{t('weeks.title')} <Badge type="replay" /></h2>
      <p className="weeks-kicker">{t('weeks.kicker')}</p>
      <p className="sub">{rich(t('weeks.sub'))}</p>
      <div ref={chartRef} className={`weeks-chart${seen ? ' wk-in' : ''}`}>
        <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-labelledby="weeks-h weeks-desc">
          <desc id="weeks-desc">{t('weeks.desc', { peak: weeks[peak].hotspots, week: fmt(weeks[peak].week), rains: fmt(RAINS_FROM) })}</desc>
          <text className="wk-axis-title" x={L} y={16}>{t('weeks.hotspots')}</text>
          {[0, 0.5, 1].map((f) => (
            <g key={f}>
              <line className="wk-grid" x1={L} x2={W - R} y1={yH(maxH * f)} y2={yH(maxH * f)} />
              <text className="wk-tick" x={L - 6} y={yH(maxH * f) + 4} textAnchor="end">{Math.round(maxH * f)}</text>
            </g>
          ))}
          {weeks.map((w, i) => bar(i, yH(w.hotspots), TOP + H1, `wk-hot${hover === i ? ' is-hover' : ''}`, tip(w)))}
          <text className="wk-label" x={x(peak) + bw / 2} y={yH(weeks[peak].hotspots) - 5} textAnchor="middle">{weeks[peak].hotspots}</text>
          <text className="wk-axis-title" x={L} y={y2 - 8}>{t('weeks.rain')}</text>
          <line className="wk-grid" x1={L} x2={W - R} y1={yR(maxR)} y2={yR(maxR)} />
          <text className="wk-tick" x={L - 6} y={yR(maxR) + 4} textAnchor="end">{Math.round(maxR)}</text>
          <text className="wk-tick" x={L - 6} y={y2 + H2 + 4} textAnchor="end">0</text>
          {weeks.map((w, i) => bar(i, yR(w.rainCalcaMm), y2 + H2, `wk-rain${hover === i ? ' is-hover' : ''}`, tip(w)))}
          {rainsIdx >= 0 && (
            <g className="wk-annot">
              <line x1={L + rainsIdx * step} x2={L + rainsIdx * step} y1={TOP} y2={y2 + H2} />
              <text x={L + rainsIdx * step + 5} y={TOP + 12}>{t('weeks.rainsReturn')}</text>
            </g>
          )}
          {monthTicks.map(({ i, label }) => (
            <text key={label} className="wk-tick" x={L + i * step + 2} y={H - 8}>{fmt(label)}</text>
          ))}
        </svg>
        {hover != null && <p className="wk-tooltip" aria-live="polite">{tip(weeks[hover])}</p>}
      </div>
      <p className="meta">{rich(t('weeks.note'))}</p>
      <details>
        <summary>{t('weeks.table')}</summary>
        <div className="table-wrap">
          <table className="tg-table">
            <thead><tr><th scope="col">{t('weeks.colWeek')}</th><th scope="col">{t('weeks.hotspots')}</th><th scope="col">{t('weeks.rain')}</th></tr></thead>
            <tbody>{weeks.map((w) => <tr key={w.week}><td>{fmt(w.week)}</td><td>{w.hotspots}</td><td>{w.rainCalcaMm}</td></tr>)}</tbody>
          </table>
        </div>
      </details>
    </section>
  );
}
