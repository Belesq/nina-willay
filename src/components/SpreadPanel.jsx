import { fmtTime, limaHour } from '../engine/time.js';
import { useLang } from '../i18n/index.jsx';
import { useEffect, useMemo, useState } from 'react';
import { CircleMarker, ImageOverlay, Pane, Rectangle, Tooltip, useMap } from 'react-leaflet';
import Badge from './Badge.jsx';
import { appendLog } from '../lib/auditLog.js';
import { distanceKm } from '../lib/geo.js';

// Spread simulation slot: engine simulateSpread({ windKmh, windDirDeg, rh, dryDays, runs, seed })
// -> { grid (rows north→south, 0..1 share of runs a cell burned), cellKm, runs, note }.
const KM_PER_DEG_LAT = 110.574;
const NEAR_KM = 15;
const pad = (h) => `${String(h).padStart(2, '0')}:00`;
const compassIndex = (deg) => Math.round((((deg % 360) + 360) % 360) / 45) % 8;

export function spreadBounds(result) {
  const { center, grid } = result;
  const cellKm = result.cellKm ?? 0.05;
  const dLat = (grid.length * cellKm) / KM_PER_DEG_LAT / 2;
  const dLon = (grid[0].length * cellKm) / (111.32 * Math.cos((center.lat * Math.PI) / 180)) / 2;
  return [[center.lat - dLat, center.lon - dLon], [center.lat + dLat, center.lon + dLon]];
}

// Grid -> PNG data URL (one pixel per cell, red with alpha by probability).
function gridImage(grid) {
  const rows = grid.length, cols = grid[0].length;
  const canvas = document.createElement('canvas');
  canvas.width = cols;
  canvas.height = rows;
  const ctx = canvas.getContext('2d');
  const img = ctx.createImageData(cols, rows);
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const p = grid[r][c];
      const i = (r * cols + c) * 4;
      // Yellow (few runs) -> deep red (most runs), clearly visible over map tiles and markers.
      img.data[i] = 230 - Math.round(p * 60); img.data[i + 1] = Math.round(200 * (1 - p)); img.data[i + 2] = 20;
      img.data[i + 3] = p > 0.01 ? Math.round(255 * Math.min(0.9, 0.45 + p * 0.45)) : 0;
    }
  }
  ctx.putImageData(img, 0, 0);
  return canvas.toDataURL('image/png');
}

/** Map layer: heatmap image + labeled outline. Zooms to the simulated area when it changes. */
// Bounds of the cells that burned in > 1% of runs (with a margin), to zoom on what matters.
function burnedBounds(result, bounds) {
  const { grid } = result;
  const rows = grid.length, cols = grid[0].length;
  let r0 = rows, r1 = -1, c0 = cols, c1 = -1;
  grid.forEach((row, r) => row.forEach((p, c) => {
    if (p > 0.01) { r0 = Math.min(r0, r); r1 = Math.max(r1, r); c0 = Math.min(c0, c); c1 = Math.max(c1, c); }
  }));
  if (r1 < 0) return bounds;
  const m = 4; // cells of margin
  r0 = Math.max(0, r0 - m); r1 = Math.min(rows - 1, r1 + m); c0 = Math.max(0, c0 - m); c1 = Math.min(cols - 1, c1 + m);
  const [[s, w], [n, e]] = bounds;
  const dy = (n - s) / rows, dx = (e - w) / cols;
  return [[n - (r1 + 1) * dy, w + c0 * dx], [n - r0 * dy, w + (c1 + 1) * dx]];
}

export function SpreadLayer({ result }) {
  const { t } = useLang();
  const map = useMap();
  const bounds = useMemo(() => spreadBounds(result), [result]);
  const focus = useMemo(() => burnedBounds(result, bounds), [result, bounds]);
  const url = useMemo(() => gridImage(result.grid), [result]);
  useEffect(() => {
    map.fitBounds(focus, { padding: [30, 30], maxZoom: 16 });
  }, [focus, map]);
  return (
    <>
      {/* Own pane above the community/hotspot circles, which would otherwise hide the centre cells. */}
      <Pane name="spread" style={{ zIndex: 450, pointerEvents: 'none' }}>
        <ImageOverlay url={url} bounds={bounds} opacity={1} className="spread-img" />
      </Pane>
      <Rectangle bounds={bounds} pathOptions={{ color: '#6a2c91', weight: 1.5, dashArray: '4 4', fill: false }} interactive={false} />
      {/* Label anchored on the top edge so it does not hide the heatmap. */}
      <CircleMarker center={[focus[1][0], (focus[0][1] + focus[1][1]) / 2]} radius={0} stroke={false} interactive={false}>
        <Tooltip permanent direction="top" className="sim-label">{t('spread.label')}</Tooltip>
      </CircleMarker>
    </>
  );
}

// Hour of weather data closest to now ("current wind").
function currentHour(weather) {
  const now = Date.now();
  let best = null;
  for (const h of weather?.hours ?? []) {
    if (h.wind == null) continue;
    const d = Math.abs(new Date(h.time).getTime() - now);
    if (!best || d < best.d) best = { h, d };
  }
  return best?.h ?? null;
}

export default function SpreadPanel({ summary, weather, declarations, simulate, result, setResult, communityDryDays = null }) {
  const { t } = useLang();
  const dryDays = communityDryDays ?? summary.dryDays;
  const [on, setOn] = useState(false);
  const [centerId, setCenterId] = useState('community');
  const community = summary.community;
  const nearDecl = useMemo(
    () => declarations.filter((d) => distanceKm(d, community) <= NEAR_KM).slice(-8).reverse(),
    [declarations, community],
  );
  const [windFrom, setWindFrom] = useState('now');
  const peakHour = summary.peak ? summary.hours.find((h) => limaHour(h.time) === summary.peak.hour && h.wind != null) : null;
  const hour = windFrom === 'peak' && peakHour ? peakHour : currentHour(weather);
  const center = nearDecl.find((d) => d.id === centerId) ?? community;
  const [error, setError] = useState(null);

  useEffect(() => {
    if (!on || !hour) {
      setResult(null);
      return;
    }
    try {
      const windDirDeg = hour.windDir == null ? null : (hour.windDir + 180) % 360; // toward which it blows
      const r = simulate({ windKmh: hour.wind, windDirDeg, rh: hour.rh, dryDays, runs: 200, seed: 1 });
      if (!r?.grid?.length) throw new Error(t('spread.noGrid'));
      setResult({ ...r, center: { lat: center.lat, lon: center.lon }, input: { hour, windDirDeg } });
      setError(null);
    } catch (err) {
      setResult(null);
      setError(err.message || t('spread.failed'));
    }
  }, [on, hour, center, dryDays, simulate, setResult]);

  function toggle(v) {
    setOn(v);
    if (v) appendLog({ type: 'spread_simulated', community: community.name, text: t('spread.log', { label: t('spread.label') }) });
  }

  const max = result?.grid ? Math.max(...result.grid.flat()) : null;
  return (
    <section className="panel col-6" aria-labelledby="spread-h">
      <h2 id="spread-h">
        {t('spread.title')} <Badge type="illustrative">{t('spread.label')}</Badge>
      </h2>
      <p className="sub">{t('spread.sub')}</p>
      <label className="toggle-line">
        <input type="checkbox" checked={on} onChange={(e) => toggle(e.target.checked)} /> {t('spread.show')}
      </label>
      <label className="obs-q">
        <span>{t('spread.wind')}</span>
        <select value={windFrom} onChange={(e) => setWindFrom(e.target.value)}>
          <option value="now">{t('spread.currentHour')}</option>
          {peakHour && <option value="peak">{t('spread.peakHour', { hour: pad(summary.peak.hour), day: t(summary.dayOffset === 1 ? 'dayWord.tomorrow' : 'dayWord.today') })}</option>}
        </select>
      </label>
      <label className="obs-q">
        <span>{t('spread.start')}</span>
        <select value={centerId} onChange={(e) => setCenterId(e.target.value)}>
          <option value="community">{t('spread.centre', { name: community.name })}</option>
          {nearDecl.map((d) => (
            <option key={d.id} value={d.id}>
              {t('spread.declared', { date: d.date, w: `${pad(d.start)}–${pad(d.end)}`, type: t(`burnType.${d.type}`), ex: d.seed ? t('spread.example') : '' })}
            </option>
          ))}
        </select>
      </label>
      {!hour && <p className="error" role="alert">{t('spread.noWind')}</p>}
      {hour && (
        <p className="meta">
          {t('spread.windUsed', {
            wind: hour.wind,
            dir: hour.windDir != null ? t('spread.dirFrom', { c: t('spread.compass')[compassIndex(hour.windDir)], deg: hour.windDir }) : t('spread.dirUnknown'),
            time: fmtTime(hour.time),
            tz: t('time'),
            rh: hour.rh ?? t('na'),
            days: communityDryDays != null ? t('spread.daysCommunity', { n: communityDryDays }) : t('spread.daysForecast', { n: `${summary.dryDays}${summary.dryDaysAtLeast ? '+' : ''}` }),
          })}
        </p>
      )}
      {error && <p className="error" role="alert">{error}</p>}
      {on && result?.grid && (
        <p className="meta" aria-live="polite">
          {t('spread.result', {
            runs: result.runs,
            rows: result.grid.length,
            cols: result.grid[0].length,
            m: Math.round((result.cellKm ?? 0.05) * 1000),
            km: (result.grid.length * (result.cellKm ?? 0.05)).toFixed(1),
            max: Math.round(max * 100),
          })}{' '}
          {t('spread.note')}
        </p>
      )}
    </section>
  );
}
