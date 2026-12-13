const API = 'https://api.open-meteo.com/v1/forecast';
const HOURLY = 'temperature_2m,relative_humidity_2m,precipitation,wind_speed_10m,wind_gusts_10m,wind_direction_10m';

// How far back we look for rain. daysSinceRain() reports "≥ PAST_DAYS" when none is found.
export const PAST_DAYS = 14;

/** Fetch observed and forecast hourly weather in the UI's established shape. */
export async function fetchHourly(lat, lon, fetchImpl = fetch) {
  const params = new URLSearchParams({
    latitude: String(lat), longitude: String(lon), hourly: HOURLY,
    past_days: String(PAST_DAYS), forecast_days: '3', timezone: 'America/Lima', wind_speed_unit: 'kmh',
  });
  const response = await fetchImpl(`${API}?${params}`);
  if (!response.ok) throw new Error(`Open-Meteo request failed (${response.status})`);
  return { source: 'Open-Meteo (forecast API)', fetchedAt: new Date().toISOString(), hours: parseHourly(await response.json()), pastDays: PAST_DAYS };
}

function parseHourly(data) {
  const h = data.hourly;
  if (!h || !Array.isArray(h.time) || !Array.isArray(h.temperature_2m)) {
    throw new Error('Open-Meteo returned an incomplete hourly response');
  }
  const hours = h.time.map((time, i) => ({
    // timezone=America/Lima returns Lima wall time (UTC−5, no DST); convert to an absolute instant.
    time: new Date(`${time}:00-05:00`).toISOString(),
    temp: h.temperature_2m[i] ?? null,
    rh: h.relative_humidity_2m?.[i] ?? null,
    wind: h.wind_speed_10m?.[i] ?? null,
    gust: h.wind_gusts_10m?.[i] ?? null,
    // Meteorological convention: degrees clockwise from north the wind comes FROM.
    windDir: h.wind_direction_10m?.[i] ?? null,
    precip: h.precipitation?.[i] ?? null,
  }));
  return hours;
}

export const ARCHIVE_API = 'https://archive-api.open-meteo.com/v1/archive';

/**
 * Historical hourly weather (Open-Meteo archive API) for a past day, with PAST_DAYS of lookback
 * so days-since-rain works exactly as in live mode. Same shape as fetchHourly().
 */
export async function fetchArchiveHourly(lat, lon, date, fetchImpl = fetch) {
  const day = (offset) => new Date(Date.parse(`${date}T12:00:00Z`) + offset * 86400000).toISOString().slice(0, 10);
  const params = new URLSearchParams({
    latitude: String(lat), longitude: String(lon), hourly: HOURLY,
    start_date: day(-PAST_DAYS), end_date: date, timezone: 'America/Lima', wind_speed_unit: 'kmh',
  });
  const response = await fetchImpl(`${ARCHIVE_API}?${params}`);
  if (!response.ok) throw new Error(`Open-Meteo archive request failed (${response.status})`);
  return { source: 'Open-Meteo (historical archive API)', fetchedAt: new Date().toISOString(), hours: parseHourly(await response.json()), pastDays: PAST_DAYS, archiveDate: date };
}
