import { useEffect } from 'react';
import { GeoJSON, useMap } from 'react-leaflet';

// Draws protected-area boundaries and, when first shown, widens the view to include them.
export default function ProtectedAreaLayer({ areas, communities }) {
  const map = useMap();
  useEffect(() => {
    if (!areas?.length) return;
    const pts = [...communities.map((c) => [c.lat, c.lon])];
    for (const a of areas) for (const poly of a.polys) for (const [lon, lat] of poly[0]) pts.push([lat, lon]);
    map.fitBounds(pts, { padding: [24, 24], maxZoom: 12 });
  }, [areas, communities, map]);
  if (!areas?.length) return null;
  return areas.map((a) => (
    <GeoJSON
      key={a.name}
      data={a.feature}
      interactive={false}
      style={{ color: '#2f7d4f', weight: 2, fillColor: '#2f7d4f', fillOpacity: 0.12, dashArray: '6 4' }}
    />
  ));
}
