import { useEffect, useRef } from 'react';
import { MapContainer, TileLayer, CircleMarker, Tooltip, useMap } from 'react-leaflet';

const FIT = { padding: [24, 24], maxZoom: 12 };
const boundsOf = (cs) => cs.map((c) => [c.lat, c.lon]);

// On load: fit all communities. On selection change: pan to the selected one without zooming
// in, so the other communities stay visible when possible.
function Framing({ communities, selected }) {
  const map = useMap();
  const first = useRef(true);
  useEffect(() => {
    // Initial fit comes from MapContainer `bounds`; refit (no animation) when the layout size changes.
    const fit = () => {
      map.invalidateSize({ animate: false });
      map.fitBounds(boundsOf(communities), { ...FIT, animate: false });
    };
    const t = setTimeout(fit, 200);
    window.addEventListener('resize', fit);
    return () => {
      clearTimeout(t);
      window.removeEventListener('resize', fit);
    };
  }, [map, communities]);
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

export default function CommunityMap({ communities, selectedId, onSelect, picking = false, children }) {
  const selected = communities.find((c) => c.id === selectedId);
  return (
    <div className={`map${picking ? ' picking' : ''}`} aria-label="Map of demo communities (approximate locations), declared burns and satellite hotspots" role="region">
      <MapContainer bounds={boundsOf(communities)} boundsOptions={FIT} zoomSnap={0.25} scrollWheelZoom={false} style={{ height: '100%', width: '100%' }}>
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        {communities.map((c) => {
          const active = c.id === selectedId;
          return (
            <CircleMarker
              key={c.id}
              center={[c.lat, c.lon]}
              radius={active ? 11 : 8}
              pathOptions={{ color: active ? '#2a1f17' : '#b4441b', weight: active ? 3 : 2, fillColor: '#b4441b', fillOpacity: active ? 0.85 : 0.5 }}
              eventHandlers={{ click: (e) => { e.originalEvent?.stopPropagation?.(); onSelect(c.id); } }}
              bubblingMouseEvents={false}
            >
              <Tooltip direction="top" offset={[0, -8]} permanent={active}>
                {c.name}{c.approx ? ' (approx.)' : ''}
              </Tooltip>
            </CircleMarker>
          );
        })}
        <Framing communities={communities} selected={selected} />
        {children}
      </MapContainer>
    </div>
  );
}
