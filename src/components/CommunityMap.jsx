import { useEffect } from 'react';
import { MapContainer, TileLayer, CircleMarker, Tooltip, useMap } from 'react-leaflet';

function FlyTo({ community }) {
  const map = useMap();
  useEffect(() => {
    if (community) map.flyTo([community.lat, community.lon], 11, { duration: 0.6 });
  }, [community, map]);
  return null;
}

export default function CommunityMap({ communities, selectedId, onSelect }) {
  const selected = communities.find((c) => c.id === selectedId);
  return (
    <div className="map" aria-label="Map of demo communities (approximate locations)" role="region">
      <MapContainer center={[-13.34, -72.05]} zoom={10} scrollWheelZoom={false} style={{ height: '100%', width: '100%' }}>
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
              eventHandlers={{ click: () => onSelect(c.id) }}
            >
              <Tooltip direction="top" offset={[0, -8]} permanent={active}>
                {c.name}{c.approx ? ' (approx.)' : ''}
              </Tooltip>
            </CircleMarker>
          );
        })}
        <FlyTo community={selected} />
      </MapContainer>
    </div>
  );
}
