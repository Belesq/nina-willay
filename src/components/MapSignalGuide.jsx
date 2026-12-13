import { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import L from 'leaflet';
import { useMap } from 'react-leaflet';
import { useLang } from '../i18n/index.jsx';
import { fmtShort } from '../engine/time.js';
import { levelOf } from './HotspotLayer.jsx';
import { CONFIDENCE_LEVELS } from '../engine/index.js';

const PAGE_SIZE = 8;
const LEVEL_ES = {
  satellite_unverified: 'Solo satélite, sin verificar',
  community_report_received: 'Aviso comunal recibido',
  corroborated_by_second_source: 'Corroborado por otra fuente',
  confirmed_by_authority: 'Confirmado por autoridad',
};
const LEVEL_SHORT_ES = {
  satellite_unverified: 'Solo satélite',
  community_report_received: 'Aviso comunal',
  corroborated_by_second_source: 'Corroborado',
  confirmed_by_authority: 'Confirmado',
};
const matchKind = (check) => check.declaration?.telegram ? 'telegram' : check.declaration ? 'demo' : 'unmatched';

/** Map key mounted as a Leaflet control beside the points it explains. */
export function MapSignalLegendControl({ replayRange, liveState = 'unknown' }) {
  const { lang } = useLang();
  const es = lang === 'es';
  const map = useMap();
  const [host, setHost] = useState(null);
  useEffect(() => {
    const corner = map.getContainer().querySelector('.leaflet-top.leaflet-right');
    if (!corner) return undefined;
    const node = document.createElement('div');
    node.className = 'leaflet-control map-signal-map-control';
    node.setAttribute('role', 'group');
    L.DomEvent.disableClickPropagation(node);
    L.DomEvent.disableScrollPropagation(node);
    corner.appendChild(node);
    setHost(node);
    return () => { node.remove(); setHost(null); };
  }, [map]);
  if (!host) return null;

  const state = liveState === 'ready'
    ? (es ? 'NRT cargado · últimas 48 h' : 'NRT loaded · last 48 h')
    : liveState === 'loading'
      ? (es ? 'NRT consultando · últimas 48 h' : 'NRT checking · last 48 h')
      : liveState === 'error'
        ? (es ? 'NRT sin datos disponibles; no se puede determinar si hubo detecciones.' : 'NRT unavailable; detections cannot be determined.')
        : (es ? 'NRT · capa separada · últimas 48 h' : 'NRT · separate layer · last 48 h');

  return createPortal(
      <div className="map-signal-map-control__content" role="group" aria-label={es ? 'Leyenda del mapa y estado FIRMS' : 'Map legend and FIRMS status'}>
      <strong>{es ? 'Historial NASA FIRMS' : 'NASA FIRMS history'}{replayRange ? ' · ' + replayRange.replace(' to ', ' – ') : ''}</strong>
      <ul>
        {CONFIDENCE_LEVELS.map((level) => (
          <li key={level.id}><span aria-hidden="true" className="map-signal-swatch" style={{ background: level.color }} />{es ? LEVEL_ES[level.id] : level.label}</li>
        ))}
        <li><span aria-hidden="true" className="map-signal-cluster-swatch">4</span>{es ? 'Número agrupado: acerca para ver puntos individuales' : 'Numbered group: zoom in to see individual points'}</li>
        <li><span aria-hidden="true" className="map-signal-live-dot" />{es ? 'Amarillo: FIRMS NRT, 48 h' : 'Yellow: FIRMS NRT, 48 h'}</li>
        <li><span aria-hidden="true" className="map-signal-ring" />{es ? 'Borde discontinuo: sin coincidencia' : 'Dashed outline: unmatched'}</li>
        <li><span aria-hidden="true" className="map-signal-ring map-signal-ring--solid" />{es ? 'Borde continuo: aviso o declaración coincidente' : 'Solid outline: matching report or declaration'}</li>
      </ul>
      <p className="map-signal-map-control__status" aria-live="polite"><span aria-hidden="true" className="map-signal-live-dot" />{state}</p>
    </div>,
    host,
  );
}

/** Filters plus a keyboard-accessible linked list for selecting individual historical detections. */
export default function MapSignalGuide({ checks = [], selectedId, onSelect, onVisibleChange }) {
  const { lang } = useLang();
  const es = lang === 'es';
  const [enabled, setEnabled] = useState({ demo: true, telegram: true, unmatched: true });
  const [page, setPage] = useState(0);
  const visible = useMemo(() => checks.filter((c) =>
    enabled[levelOf(c.level).id] !== false && enabled[matchKind(c)] !== false
  ), [checks, enabled]);
  const visibleIds = useMemo(() => new Set(visible.map((c) => c.hotspot.id)), [visible]);
  useEffect(() => onVisibleChange?.(visibleIds), [visibleIds, onVisibleChange]);
  useEffect(() => {
    if (!visible.some((c) => c.hotspot.id === selectedId) && selectedId) onSelect(null);
  }, [visible, selectedId, onSelect]);
  const start = page * PAGE_SIZE;
  const rows = visible.slice(start, start + PAGE_SIZE);
  const toggle = (key) => { setEnabled((v) => ({ ...v, [key]: !v[key] })); setPage(0); };
  const matchLabel = (check) => {
    const kind = matchKind(check);
    return kind === 'demo' ? (es ? 'coincidencia demo local' : 'local demo match')
      : kind === 'telegram' ? (es ? 'coincidencia con aviso de Telegram' : 'Telegram notice match')
        : (es ? 'sin coincidencia' : 'unmatched');
  };

  return (
    <section aria-label={es ? 'Filtros y lista de detecciones históricas' : 'Historical detection filters and list'} className="map-signal-guide">
      <div className="map-signal-guide__explore">
        <strong>{es ? 'Filtrar y explorar detecciones históricas' : 'Filter and explore historical detections'}</strong>
        <fieldset>
          <legend className="visually-hidden">{es ? 'Categorías visibles en el mapa' : 'Visible map categories'}</legend>
          {CONFIDENCE_LEVELS.map((level) => (
            <label key={level.id}>
              <input type="checkbox" checked={enabled[level.id] !== false} onChange={() => toggle(level.id)} />
              {es ? LEVEL_SHORT_ES[level.id] : level.label}
            </label>
          ))}
          <label><input type="checkbox" checked={enabled.demo} onChange={() => toggle('demo')} />{es ? 'Declaración demo local' : 'Local demo declaration'}</label>
          <label><input type="checkbox" checked={enabled.telegram} onChange={() => toggle('telegram')} />{es ? 'Aviso de Telegram' : 'Telegram notice'}</label>
          <label><input type="checkbox" checked={enabled.unmatched} onChange={() => toggle('unmatched')} />{es ? 'Sin coincidencia' : 'Unmatched'}</label>
        </fieldset>
        <p aria-live="polite">{es
          ? visible.length + ' de ' + checks.length + ' detecciones visibles. Selecciona una para centrarla y abrir su análisis.'
          : visible.length + ' of ' + checks.length + ' detections shown. Select one to center it and open its analysis.'}</p>
        <ol className="map-signal-list">
          {rows.map((c) => (
            <li key={c.hotspot.id}>
              <button type="button" aria-pressed={selectedId === c.hotspot.id} onClick={() => onSelect(c.hotspot.id)}>
                {fmtShort(c.hotspot.time)} · {c.hotspot.lat.toFixed(2)}, {c.hotspot.lon.toFixed(2)} · {es ? LEVEL_SHORT_ES[levelOf(c.level).id] : levelOf(c.level).label} · {matchLabel(c)}
              </button>
            </li>
          ))}
        </ol>
        {visible.length > PAGE_SIZE && (
          <div className="map-signal-guide__pages">
            <button type="button" className="btn-ghost" disabled={!page} onClick={() => setPage((p) => p - 1)}>{es ? 'Anterior' : 'Previous'}</button>
            <span>{page + 1} / {Math.ceil(visible.length / PAGE_SIZE)}</span>
            <button type="button" className="btn-ghost" disabled={start + PAGE_SIZE >= visible.length} onClick={() => setPage((p) => p + 1)}>{es ? 'Siguiente' : 'Next'}</button>
          </div>
        )}
      </div>
    </section>
  );
}
