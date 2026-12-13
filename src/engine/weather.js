const API = 'https://api.open-meteo.com/v1/forecast';
const HOURLY = 'temperature_2m,relative_humidity_2m,precipitation,wind_speed_10m,wind_gusts_10m,wind_direction_10m';
// Extra variables for the v0.2 published indices (docs/VALIDATION.md). The archive API has no 0–1 cm soil layer.
const HOURLY_V02 = `${HOURLY},dew_point_2m,vapour_pressure_deficit,et0_fao_evapotranspiration`;
const LIVE_HOURLY = `${HOURLY_V02},soil_moisture_0_to_1cm`;
// History for the 30-day seasonal percentile.
export const HISTORY_DAYS = 31;

// How far back we look for rain. daysSinceRain() reports "≥ PAST_DAYS" when none is found.
export const PAST_DAYS = 14;

/** Fetch observed and forecast hourly weather in the UI's established shape. */
export async function fetchHourly(lat, lon, fetchImpl = fetch) {
  const params = new URLSearchParams({
    latitude: String(lat), longitude: String(lon), hourly: LIVE_HOURLY,
    past_days: String(HISTORY_DAYS), forecast_days: '3', timezone: 'America/Lima', wind_speed_unit: 'kmh',
  });
  const response = await fetchImpl(`${API}?${params}`);
  if (!response.ok) throw new Error(`Open-Meteo request failed (${response.status})`);
  const history = parseHourly(await response.json());
  // v0.1 is frozen: it keeps seeing exactly the PAST_DAYS lookback it always had. The full history is only for v0.2 indices.
  // The response ends on the last forecast day (today + 2), so the old window started PAST_DAYS + 2 days before it.
  const fromDay = history.length ? addDaysStr(history[history.length - 1].time, -(PAST_DAYS + 2)) : null;
  const hours = fromDay ? history.filter((h) => localDate(h.time) >= fromDay) : history;
  return { source: 'Open-Meteo (forecast API)', fetchedAt: new Date().toISOString(), hours, history, pastDays: PAST_DAYS };
}

const localDate = (iso) => new Date(Date.parse(iso) - 5 * 3600000).toISOString().slice(0, 10); // Lima is UTC−5, no DST
const addDaysStr = (iso, n) => new Date(Date.parse(`${localDate(iso)}T12:00:00Z`) + n * 86400000).toISOString().slice(0, 10);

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
    dew: h.dew_point_2m?.[i] ?? null,
    vpd: h.vapour_pressure_deficit?.[i] ?? null,
    soil: h.soil_moisture_0_to_1cm?.[i] ?? null,
    et0: h.et0_fao_evapotranspiration?.[i] ?? null,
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
    latitude: String(lat), longitude: String(lon), hourly: HOURLY_V02,
    start_date: day(-PAST_DAYS), end_date: date, timezone: 'America/Lima', wind_speed_unit: 'kmh',
  });
  const response = await fetchImpl(`${ARCHIVE_API}?${params}`);
  if (!response.ok) throw new Error(`Open-Meteo archive request failed (${response.status})`);
  const out = { source: 'Open-Meteo (historical archive API)', fetchedAt: new Date().toISOString(), hours: parseHourly(await response.json()), pastDays: PAST_DAYS, archiveDate: date };
  out.history = out.hours;
  out.replay = true; // no 30-day history: no seasonal percentile in replay mode
  return out;
}
