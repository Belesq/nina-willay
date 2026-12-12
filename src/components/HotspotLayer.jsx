import { CircleMarker, Tooltip } from 'react-leaflet';
import { CONFIDENCE_LEVELS } from '../engine/index.js';

export const levelOf = (id) => CONFIDENCE_LEVELS.find((l) => l.id === id) ?? CONFIDENCE_LEVELS[0];
const fmt = (iso) => new Date(iso).toLocaleString([], { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });

export default function HotspotLayer({ checks, selectedId, onSelect }) {
  return checks.map((c) => {
    const lvl = levelOf(c.level);
    const sel = c.hotspot.id === selectedId;
    return (
      <CircleMarker
        key={c.hotspot.id}
        center={[c.hotspot.lat, c.hotspot.lon]}
        radius={sel ? 10 : 7}
        bubblingMouseEvents={false}
        pathOptions={{
          color: sel ? '#000' : c.declared ? '#ffffff' : '#2a1f17',
          weight: sel ? 3 : 2,
          dashArray: c.declared ? undefined : '3 2',
          fillColor: lvl.color,
          fillOpacity: 0.9,
        }}
        eventHandlers={{ click: () => onSelect(c.hotspot.id) }}
      >
        <Tooltip direction="top" offset={[0, -6]}>
          Satellite hotspot · {c.declared ? 'planned (declared)' : 'undeclared'}
          <br />
          {lvl.label} · {fmt(c.hotspot.time)}
        </Tooltip>
      </CircleMarker>
    );
  });
}
