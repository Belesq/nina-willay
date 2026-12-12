const API = 'https://api.open-meteo.com/v1/forecast';
const HOURLY = 'temperature_2m,relative_humidity_2m,precipitation,wind_speed_10m,wind_gusts_10m';

/** Fetch observed and forecast hourly weather in the UI's established shape. */
export async function fetchHourly(lat, lon, fetchImpl = fetch) {
  const params = new URLSearchParams({
    latitude: String(lat), longitude: String(lon), hourly: HOURLY,
    past_days: '7', forecast_days: '3', timezone: 'America/Lima', wind_speed_unit: 'kmh',
  });
  const response = await fetchImpl(`${API}?${params}`);
  if (!response.ok) throw new Error(`Open-Meteo request failed (${response.status})`);
  const data = await response.json();
  const h = data.hourly;
  if (!h || !Array.isArray(h.time) || !Array.isArray(h.temperature_2m)) {
    throw new Error('Open-Meteo returned an incomplete hourly response');
  }
  const hours = h.time.map((time, i) => ({
    // Open-Meteo's timezone=auto timestamps are local wall time. The dashboard's
    // Date-based grouping expects local browser time (the pilot is in Peru).
    time: new Date(`${time}:00-05:00`).toISOString(),
    temp: h.temperature_2m[i] ?? null,
    rh: h.relative_humidity_2m?.[i] ?? null,
    wind: h.wind_speed_10m?.[i] ?? null,
    gust: h.wind_gusts_10m?.[i] ?? null,
    precip: h.precipitation?.[i] ?? null,
  }));
  return { source: 'Open-Meteo (forecast API)', fetchedAt: new Date().toISOString(), hours };
}
