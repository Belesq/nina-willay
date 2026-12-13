import { useEffect, useMemo, useState } from 'react';
import { CircleMarker, Tooltip, useMapEvents } from 'react-leaflet';
import { fetchHourly } from '../engine/weather.js';
import { dailySummary } from '../engine/risk.js';
import { computeIndicators } from '../engine/indices.js';
import { afternoonFuelMoisture, fetchSlope } from '../engine/terrain.js';
import { limaDateStr, limaHour } from '../engine/time.js';
import { avoidRanges, span } from '../lib/prevention.js';
import { rich, useLang } from '../i18n/index.jsx';
import Badge from './Badge.jsx';

const round2 = (x) => Math.round(x * 100) / 100;

/** Map click → a point rounded to 0.01° (about 1 km). Kept only in memory, never stored or logged. */
export function PointPicker({ active, onPick }) {
  useMapEvents({ click(e) { if (active) onPick({ lat: round2(e.latlng.lat), lon: round2(e.latlng.lng) }); } });
  return null;
}

export function PointMarker({ point }) {
  const { t } = useLang();
  if (!point) return null;
  return (
    <CircleMarker center={[point.lat, point.lon]} radius={8} bubblingMouseEvents={false} pathOptions={{ color: '#111', weight: 3, fillColor: '#ffffff', fillOpacity: 0.9 }}>
      <Tooltip direction="top" offset={[0, -6]} permanent>{t('point.marker')}</Tooltip>
    </CircleMarker>
  );
}

export default function PointPanel({ point, onClear }) {
  const { t, lang } = useLang();
  const es = lang === 'es';
  const [weather, setWeather] = useState(null);
  const [terrain, setTerrain] = useState(null);
  const [error, setError] = useState(null);
  const [terrainError, setTerrainError] = useState(null);
  useEffect(() => {
    if (!point) return undefined;
    let alive = true;
    setWeather(null); setTerrain(null); setError(null); setTerrainError(null);
    fetchHourly(point.lat, point.lon).then((w) => alive && setWeather(w)).catch((e) => alive && setError(e.message));
    fetchSlope(point.lat, point.lon).then((s) => alive && setTerrain(s)).catch((e) => alive && setTerrainError(e.message));
    return () => { alive = false; };
  }, [point]);
  const place = useMemo(() => (point ? { id: 'point', name: t('point.name'), lat: point.lat, lon: point.lon, approx: true } : null), [point, t]);
  const view = useMemo(() => {
    if (!weather || !place) return null;
    const now = Date.now();
    const summary = dailySummary(place, weather, 0, now);
    return { summary, avoid: avoidRanges(summary), ind: computeIndicators(place, weather, now), fuel: afternoonFuelMoisture(weather.hours, summary.date, limaDateStr, limaHour) };
  }, [weather, place]);

  if (!point) return <p className="meta point-hint">{t('point.hint')}</p>;
  const fmt = (x, d = 1) => x.toFixed(d);
  return (
    <section className="point-panel" aria-labelledby="point-h" aria-live="polite">
      <h3 id="point-h">
        {t('point.title', { lat: fmt(point.lat, 2), lon: fmt(point.lon, 2) })} <Badge type="real" /> <Badge type="experimental" />
      </h3>
      <p className="meta">{t('point.privacy')}</p>
      {error && <p className="error" role="alert">{t('point.error', { error })}</p>}
      {!error && !view && <p className="meta">{t('point.loading')}</p>}
      {view && (
        <>
          <p className="headline-avoid point-avoid">
            {view.summary.postpone || view.avoid.length === 0 || view.avoid.some((r) => r.start === 6 && r.end === 18)
              ? t('point.avoidAll')
              : t('point.avoid', { ranges: view.avoid.map(span).join(', ') })}
          </p>
          <p>{rich(t(view.summary.postpone ? 'point.noWindows' : 'point.windows', { w: view.summary.windows.map(span).join(', ') }))}</p>
          <p className="meta">
            {es
              ? 'La recomendación usa la regla experimental de Nina Willay, no el conteo de los cuatro índices de abajo. Para contar, una hora debe estar entre 06:00 y 17:00 (17:00 excluida), tener puntaje menor a 45 y viento menor a 15 km/h. Se excluye si algún modelo disponible pronostica ráfagas de 39 km/h o más. La ventana requiere al menos dos horas consecutivas. El aviso cubre de 06:00 a 18:00 y deja fuera esas ventanas. Si no se forma ninguna, indica evitar todo uso de fuego en ese período.'
              : 'This recommendation uses Nina Willay’s experimental rule, not the four-index count below. To qualify, an hour must be from 06:00 to 17:00 (17:00 excluded), score below 45 and have wind below 15 km/h. It is excluded if any available model forecasts gusts of 39 km/h or more. A qualifying window needs at least two consecutive hours. The warning covers 06:00–18:00, excluding those windows. If none qualify, it advises avoiding all fire use during that period.'}
          </p>
          <details className="point-index-context">
            <summary>{es ? 'Cómo leer los cuatro índices publicados' : 'How to read the four published indices'}</summary>
            <p>{rich(t('ind.agreement', { n: view.ind.agreement.high, of: view.ind.agreement.of }))}</p>
            <p className="meta">
              {t('point.indices', {
                ffwi: view.ind.ffwi.value ?? '—', ang: view.ind.angstrom.value ?? '—', vpd: view.ind.vpd.value ?? '—', gust: view.ind.gust.value ?? '—',
              })}
            </p>
            <p className="meta">
              {es
                ? 'Son un contraste de contexto con umbrales publicados. No producen la advertencia anterior ni están calibrados como probabilidad de incendio.'
                : 'They provide context using published thresholds. They do not produce the warning above and are not calibrated as fire probabilities.'}
            </p>
          </details>
          {view.fuel && <p>{rich(t('point.fuel', { v: fmt(view.fuel.value), at: `${String(view.fuel.hour).padStart(2, '0')}:00` }))} <span className="meta">{t('point.fuelNote')}</span></p>}
        </>
      )}
      {terrain && (
        <p>
          {rich(t(terrain.slope >= 10 ? 'point.slopeHigh' : 'point.slope', { deg: fmt(terrain.slope), f: fmt(terrain.factor), elev: Math.round(terrain.elevation) }))}{' '}
          <span className="meta">{t('point.slopeNote')}</span>
        </p>
      )}
      {terrainError && <p className="error" role="alert">{t('point.terrainError', { error: terrainError })}</p>}
      <p className="meta">{t('point.sources')}</p>
      <button type="button" className="btn-ghost" onClick={onClear}>{t('point.clear')}</button>
    </section>
  );
}
