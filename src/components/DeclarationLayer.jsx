import L from 'leaflet';
import { Marker, Tooltip, CircleMarker, useMapEvents } from 'react-leaflet';

const pad = (h) => `${String(h).padStart(2, '0')}:00`;

const declIcon = (demoSeed) =>
  L.divIcon({
    className: '',
    html: `<span class="decl-icon${demoSeed ? ' seed' : ''}" aria-hidden="true">D</span>`,
    iconSize: [22, 22],
    iconAnchor: [11, 11],
  });

export function MapClickCatcher({ active, onPick }) {
  useMapEvents({
    click(e) {
      if (active) onPick({ lat: e.latlng.lat, lon: e.latlng.lng });
    },
  });
  return null;
}

export default function DeclarationLayer({ declarations, draft }) {
  return (
    <>
      {declarations.map((d) => (
        <Marker key={d.id} position={[d.lat, d.lon]} icon={declIcon(d.seed)} keyboard={false}>
          <Tooltip direction="top" offset={[0, -10]}>
            Declared burn (DEMO){d.seed ? ' · example' : ''}
            <br />
            {d.communityName} · {d.date} · {pad(d.start)}–{pad(d.end)}
            <br />
            {d.type}
          </Tooltip>
        </Marker>
      ))}
      {draft && (
        <CircleMarker center={[draft.lat, draft.lon]} radius={9} pathOptions={{ color: '#1d5fbf', dashArray: '3 3', weight: 2, fillOpacity: 0.15 }}>
          <Tooltip permanent direction="top" offset={[0, -8]}>New declaration</Tooltip>
        </CircleMarker>
      )}
    </>
  );
}
