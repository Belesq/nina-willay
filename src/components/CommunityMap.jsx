import { useEffect, useMemo, useRef } from 'react';
import { MapContainer, TileLayer, CircleMarker, Tooltip, useMap } from 'react-leaflet';
import { useLang } from '../i18n/index.jsx';

const FIT = { padding: [24, 24], maxZoom: 12 };
const boundsOf = (cs) => cs.map((c) => [c.lat, c.lon]);
const NO_POINTS = [];

// On load: fit all communities. On selection change: pan to the selected one without zooming
// in, so the other communities stay visible when possible.
function Framing({ points, selected, visible }) {
  const map = useMap();
  const first = useRef(true);
  useEffect(() => {
    // Initial fit comes from MapContainer `bounds`; refit (no animation) when the layout size changes.
    const fit = () => {
      map.invalidateSize({ animate: false });
      map.fitBounds(points, { ...FIT, animate: false });
    };
    const t = setTimeout(fit, 200);
    window.addEventListener('resize', fit);
    return () => {
      clearTimeout(t);
      window.removeEventListener('resize', fit);
    };
  }, [map, points]);
  useEffect(() => {
    if (!visible) return undefined;
    // The map's tab just became visible: Leaflet must re-measure its container, then frame the points again.
    const t = setTimeout(() => {
      map.invalidateSize({ animate: false });
      map.fitBounds(points, { ...FIT, animate: false });
    }, 60);
    return () => clearTimeout(t);
  }, [visible, map, points]);
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    if (selected && !map.getBounds().pad(-0.1).contains([selected.lat, selected.lon])) {
      map.panTo([selected.lat, selected.lon], { animate: true });
    }
  }, [selected, map]);
  return null;
}

export default function CommunityMap({ communities, selectedId, onSelect, picking = false, extraPoints = NO_POINTS, visible = true, children }) {
  const { t } = useLang();
  const selected = communities.find((c) => c.id === selectedId);
  const lang = document.documentElement.lang === 'es' ? 'es' : 'en';
  // Always includes all communities; extra points (hotspots) widen the frame if needed.
  const points = useMemo(() => [...boundsOf(communities), ...boundsOf(extraPoints)], [communities, extraPoints]);
  return (
    <div className={`map${picking ? ' picking' : ''}`} aria-label={t('dash.mapLabel')} role="region">
      <MapContainer bounds={points} boundsOptions={FIT} zoomSnap={0.25} scrollWheelZoom={false} style={{ height: '100%', width: '100%' }}>
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        {communities.map((c) => {
          const active = c.id === selectedId;
          const label = lang === 'es'
            ? `${c.name}, comunidad del prototipo${c.approx ? ', ubicación aproximada' : ''}${active ? ', seleccionada' : ''}.`
            : `${c.name}, prototype community${c.approx ? ', approximate location' : ''}${active ? ', selected' : ''}.`;
          const setMarkerRef = (layer) => {
            const marker = layer?.getElement();
            if (!marker) return;
            marker.setAttribute('tabindex', '0');
            marker.setAttribute('role', 'button');
            marker.setAttribute('aria-label', label);
            marker.setAttribute('aria-pressed', String(active));
            marker.setAttribute('title', label);
            marker.onkeydown = (event) => {
              if (event.key === 'Enter' || event.key === ' ') {
                event.preventDefault();
                onSelect(c.id);
              }
            };
          };
          return (
            <CircleMarker
              ref={setMarkerRef}
              key={c.id}
              center={[c.lat, c.lon]}
              radius={active ? 11 : 8}
              pathOptions={{ color: active ? '#2a1f17' : '#b4441b', weight: active ? 3 : 2, fillColor: '#b4441b', fillOpacity: active ? 0.85 : 0.5 }}
              eventHandlers={{ click: (e) => { e.originalEvent?.stopPropagation?.(); onSelect(c.id); } }}
              bubblingMouseEvents={false}
            >
              <Tooltip direction="top" offset={[0, -8]} permanent={active}>
                {c.name}{c.approx ? ` ${t('dash.approx')}` : ''}
              </Tooltip>
            </CircleMarker>
          );
        })}
        <Framing points={points} selected={selected} visible={visible} />
        {children}
      </MapContainer>
    </div>
  );
}
