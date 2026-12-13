import { useEffect, useMemo, useState } from 'react';
import L from 'leaflet';
import { CircleMarker, Marker, Tooltip, useMap } from 'react-leaflet';
import { fmtShort } from '../engine/time.js';
import { CONFIDENCE_LEVELS } from '../engine/index.js';
import { useLang } from '../i18n/index.jsx';

export const levelOf = (id) => CONFIDENCE_LEVELS.find((l) => l.id === id) ?? CONFIDENCE_LEVELS[0];

function AccessibleHotspot({ check: c, selectedId, onSelect }) {
  const { t, lang } = useLang();
  const lvl = levelOf(c.level);
  const sel = c.hotspot.id === selectedId;
  const match = c.declaration?.telegram
    ? (lang === 'es' ? 'coincide con un aviso de Telegram' : 'matches a Telegram notice')
    : c.declared
      ? (lang === 'es' ? 'coincide con una declaración demo local' : 'matches a local demo declaration')
      : (lang === 'es' ? 'sin declaración coincidente' : 'no matching declaration');
  const coords = `${c.hotspot.lat.toFixed(2)}, ${c.hotspot.lon.toFixed(2)}`;
  const label = `${t('hotspot.label')} · ${fmtShort(c.hotspot.time)} · ${coords} · ${t(`conf.${lvl.id}.label`)} · ${match}`;
  const setRef = (layer) => {
    const path = layer?.getElement();
    if (!path) return;
    path.setAttribute('tabindex', '0');
    path.setAttribute('role', 'button');
    path.setAttribute('aria-label', label);
    path.setAttribute('aria-pressed', String(sel));
    path.setAttribute('title', label);
    path.onkeydown = (event) => {
      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        onSelect(c.hotspot.id);
      }
    };
  };
  return (
    <CircleMarker
      ref={setRef}
      center={[c.hotspot.lat, c.hotspot.lon]}
      radius={sel ? 10 : 7}
      bubblingMouseEvents={false}
      pathOptions={{
        color: sel ? '#000' : c.declared ? '#ffffff' : '#2a1f17',
        weight: sel ? 3 : 2,
        dashArray: c.declared ? undefined : '3 2',
        fillColor: lvl.color,
        fillOpacity: 0.9,
        className: `hotspot-marker hotspot-${lvl.id}`,
      }}
      eventHandlers={{ click: () => onSelect(c.hotspot.id) }}
    >
      <Tooltip direction="top" offset={[0, -6]}>{label}<br />{t('sat.rule')}</Tooltip>
    </CircleMarker>
  );
}

function groupByScreenCell(checks, map, selectedId) {
  const buckets = new Map();
  const selected = checks.find((c) => c.hotspot.id === selectedId);
  const pending = selected ? checks.filter((c) => c !== selected) : checks;
  const grouped = [];
  if (selected) grouped.push({ id: selected.hotspot.id, checks: [selected] });
  for (const check of pending) {
    const p = map.latLngToContainerPoint([check.hotspot.lat, check.hotspot.lon]);
    const key = `${Math.floor(p.x / 42)}:${Math.floor(p.y / 42)}`;
    const bucket = buckets.get(key) ?? [];
    bucket.push(check);
    buckets.set(key, bucket);
  }
  for (const [key, items] of buckets) grouped.push({ id: key, checks: items });
  return grouped;
}

function ClusterMarker({ checks, map, lang }) {
  const count = checks.length;
  const center = [
    checks.reduce((sum, c) => sum + c.hotspot.lat, 0) / count,
    checks.reduce((sum, c) => sum + c.hotspot.lon, 0) / count,
  ];
  const label = lang === 'es'
    ? `${count} detecciones históricas agrupadas. Acerca el mapa para separarlas; si siguen agrupadas, elige una en la lista filtrable.`
    : `${count} historical detections grouped. Zoom in to separate them; if they remain grouped, choose one from the filterable list.`;
  const icon = useMemo(() => L.divIcon({
    className: 'hotspot-cluster-icon',
    html: `<span aria-hidden="true">${count}</span>`,
    iconSize: [38, 38],
    iconAnchor: [19, 19],
  }), [count]);
  const activate = () => map.setView(center, Math.min(map.getMaxZoom() ?? 18, map.getZoom() + 2), { animate: true });
  const setRef = (marker) => {
    const element = marker?.getElement();
    if (!element) return;
    element.setAttribute('role', 'button');
    element.setAttribute('tabindex', '0');
    element.setAttribute('aria-label', label);
    element.setAttribute('title', label);
    element.onkeydown = (event) => {
      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        activate();
      }
    };
  };
  return (
    <Marker
      ref={setRef}
      position={center}
      icon={icon}
      keyboard={false}
      bubblingMouseEvents={false}
      eventHandlers={{ click: activate }}
    >
      <Tooltip direction="top" offset={[0, -8]}>{label}</Tooltip>
    </Marker>
  );
}

/** Detections cluster at wider map scales; each point remains individually selectable in the linked list. */
export default function HotspotLayer({ checks = [], selectedId, onSelect, visibleIds }) {
  const map = useMap();
  const { lang } = useLang();
  const visible = useMemo(() => checks.filter((c) => !visibleIds || visibleIds.has(c.hotspot.id)), [checks, visibleIds]);
  const [groups, setGroups] = useState([]);
  useEffect(() => {
    const reflow = () => setGroups(groupByScreenCell(visible, map, selectedId));
    reflow();
    map.on('zoomend moveend resize', reflow);
    return () => map.off('zoomend moveend resize', reflow);
  }, [map, visible, selectedId]);
  useEffect(() => {
    const selected = checks.find((c) => c.hotspot.id === selectedId);
    if (!selected) return;
    const point = [selected.hotspot.lat, selected.hotspot.lon];
    if (!map.getBounds().pad(-0.08).contains(point)) map.panTo(point, { animate: true });
  }, [checks, map, selectedId]);

  return groups.map((group) => group.checks.length > 1
    ? <ClusterMarker key={`cluster-${group.id}`} checks={group.checks} map={map} lang={lang} />
    : <AccessibleHotspot key={group.checks[0].hotspot.id} check={group.checks[0]} selectedId={selectedId} onSelect={onSelect} />
  );
}

/** Reasons for a cross-check result in the interface language (the engine writes them in English). */
export function reasonsFor(check, t, lang) {
  if (lang === 'en') return check.reasons;
  const pad = (h) => `${String(h).padStart(2, '0')}:00`;
  const out = [];
  const d = check.declaration;
  if (check.declared && d) {
    out.push(t('reason.declared', { type: t(`burnType.${d.type}`).toLowerCase(), community: d.communityName, w: `${pad(d.start)}–${pad(d.end)}`, km: check.distanceKm.toFixed(1) }));
  } else {
    out.push(t('reason.noDecl', { km: 2 }));
    out.push(t('reason.noBlame'));
  }
  if (check.corroborations) out.push(t('reason.others', { n: check.corroborations }));
  if (check.hotspot.authorityConfirmed) out.push(check.hotspot.note ?? t('reason.authority'));
  return out;
}
