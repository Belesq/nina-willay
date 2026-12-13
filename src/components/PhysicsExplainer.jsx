import { useEffect, useMemo, useState } from 'react';
import { useLang } from '../i18n/index.jsx';
import { limaDateStr, limaHour } from '../engine/time.js';
import { fetchSlope, fineFuelMoisture, slopeSpreadFactor } from '../engine/terrain.js';
import Badge from './Badge.jsx';

const hh = (h) => `${String(h).padStart(2, '0')}:00`;

/**
 * Illustrative explanation drawn with today's real numbers: the valley by hour (sun, gust, humidity),
 * the estimated dry-grass moisture (Fosberg EMC [S32]) and the slope effect (McArthur's rule [S30]).
 * Motion is decorative and off under prefers-reduced-motion.
 */
export default function PhysicsExplainer({ summary, weather, simple = false }) {
  const { t } = useLang();
  const hours = useMemo(
    () => (summary.hours ?? []).filter((h) => limaDateStr(h.time) === summary.date && limaHour(h.time) >= 6 && limaHour(h.time) <= 18),
    [summary],
  );
  const peak = summary.peak?.hour ?? 15;
  const [hour, setHour] = useState(peak);
  useEffect(() => setHour(summary.peak?.hour ?? 15), [summary.community.id, summary.date]); // eslint-disable-line react-hooks/exhaustive-deps
  const h = hours.find((x) => limaHour(x.time) === hour) ?? hours[0];
  const dawn = hours.find((x) => limaHour(x.time) === 6);

  const [slope, setSlope] = useState({ status: 'loading' });
  useEffect(() => {
    let alive = true;
    setSlope({ status: 'loading' });
    fetchSlope(summary.community.lat, summary.community.lon)
      .then((s) => alive && setSlope({ status: 'ok', ...s }))
      .catch(() => alive && setSlope({ status: 'error' }));
    return () => { alive = false; };
  }, [summary.community.lat, summary.community.lon]);

  if (!h) return null;
  const gust = Math.round(h.gust ?? h.wind ?? 0);
  const rh = Math.round(h.rh ?? 0);
  const fuel = fineFuelMoisture(h.temp, h.rh);
  const fuelDawn = dawn ? fineFuelMoisture(dawn.temp, dawn.rh) : null;
  // Sun on an arc from 06:00 (left horizon) to 18:00 (right horizon).
  const f = (hour - 6) / 12;
  const sunX = 20 + f * 280;
  const sunY = 120 - Math.sin(Math.PI * f) * 95;
  const arrowLen = Math.min(150, 20 + gust * 2.4);
  const deg = slope.status === 'ok' ? slope.slope : null;
  const factor = slopeSpreadFactor(deg);
  // Draw at least 12° so the idea is visible; the text gives the real slope.
  const drawDeg = Math.min(40, Math.max(12, deg ?? 15));
  const rad = (drawDeg * Math.PI) / 180;

  return (
    <section className={`panel col-12 physics${simple ? ' physics-simple' : ''}`} aria-labelledby="phys-h">
      <h2 id="phys-h">{t('phys.title')} <Badge type="experimental">{t('phys.badge')}</Badge></h2>

      <label className="phys-slider">
        <span>{t('phys.hour')}: <strong>{hh(hour)}</strong></span>
        <input type="range" min="6" max="18" step="1" value={hour} onChange={(e) => setHour(Number(e.target.value))} aria-valuetext={hh(hour)} />
      </label>

      <svg className="phys-scene" viewBox="0 0 320 160" role="img" aria-label={t('phys.sceneAlt', { hour: hh(hour), gust, rh })}>
        <rect width="320" height="160" fill={f < 0.08 || f > 0.92 ? '#f3d9b8' : '#cfe4f3'} />
        <circle cx={sunX} cy={sunY} r="12" fill="#f2a900" />
        <path d="M0 128 L60 70 L110 118 L170 60 L230 116 L280 76 L320 112 L320 160 L0 160 Z" fill="#7c8f5a" />
        <path d="M0 140 Q160 120 320 140 L320 160 L0 160 Z" fill="#c9a96a" />
        <g className="phys-gust" transform="translate(30 40)">
          <line x1="0" y1="0" x2={arrowLen} y2="0" stroke="#1d1712" strokeWidth="5" strokeLinecap="round" />
          <path d={`M ${arrowLen} -9 L ${arrowLen + 14} 0 L ${arrowLen} 9 Z`} fill="#1d1712" />
        </g>
        <text x="30" y="30" fontSize="13" fontWeight="700" fill="#1d1712">{t('phys.gust', { gust })}</text>
        <text x="200" y="152" fontSize="13" fontWeight="700" fill="#1d1712">{t('phys.rh', { rh })}</text>
      </svg>
      <p className="phys-caption">{t('phys.sceneText')}</p>

      <h3>{t('phys.fuelTitle')}</h3>
      {fuel != null ? (
        <>
          <div className="phys-bar" role="img" aria-label={t('phys.fuelAlt', { v: fuel.toFixed(1) })}>
            <span style={{ width: `${Math.min(100, (fuel / 30) * 100)}%` }} />
          </div>
          <p>{t('phys.fuelText', { v: fuel.toFixed(1), dawn: fuelDawn != null ? fuelDawn.toFixed(1) : '—' })}</p>
        </>
      ) : (
        <p className="meta">{t('phys.noData')}</p>
      )}

      <h3>{t('phys.slopeTitle')}</h3>
      {deg != null && deg >= 10 && <p className="phys-high"><strong>{t('phys.high')}</strong></p>}
      <svg className="phys-slope" viewBox="0 0 320 120" role="img" aria-label={t('phys.slopeAlt', { deg: deg != null ? deg.toFixed(0) : '—' })}>
        <path d={`M 20 110 L 300 110 L 300 ${110 - Math.tan(rad) * 280} Z`} fill="#9aa86f" />
        <g className="phys-flame" transform={`translate(${60 + Math.cos(rad) * 60} ${110 - Math.sin(rad) * 60 - 4})`}>
          <path d="M0 0 C6 -10 10 -16 6 -26 C14 -18 18 -10 14 0 Z" fill="#d9481c" />
        </g>
        <path d={`M ${100} ${110 - Math.tan(rad) * 80 - 14} L ${220} ${110 - Math.tan(rad) * 200 - 14}`} stroke="#b4271b" strokeWidth="4" markerEnd="url(#ph-arrow)" />
        <defs><marker id="ph-arrow" markerWidth="8" markerHeight="8" refX="4" refY="4" orient="auto"><path d="M0 0 L8 4 L0 8 Z" fill="#b4271b" /></marker></defs>
      </svg>
      <p>
        {slope.status === 'loading' && t('phys.slopeLoading')}
        {slope.status === 'error' && t('phys.slopeError')}
        {slope.status === 'ok' && t('phys.slopeText', { deg: deg.toFixed(0), x: factor.toFixed(1) })}
      </p>
      <p className="meta">{t('phys.sources')}</p>
    </section>
  );
}
