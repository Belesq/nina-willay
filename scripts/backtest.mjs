#!/usr/bin/env node
/**
 * Exploratory, descriptive backtest of the experimental risk indicator against
 * the NASA FIRMS historical replay in src/data/firms_replay.json.
 *
 * Usage: node scripts/backtest.mjs [--refresh]
 * Raw Open-Meteo API responses are cached under scripts/cache/ (git-ignored).
 * This script does not fit or tune any model parameters.
 */
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { COMMUNITIES } from '../src/data/communities.js';
import { daysSinceRain, hourlyRisk, riskLevel } from '../src/engine/risk.js';
import { dailyIndices } from '../src/engine/indices.js';

const SCRIPT_DIR = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(SCRIPT_DIR, '..');
const CACHE_DIR = path.join(SCRIPT_DIR, 'cache');
const RESULTS_FILE = path.join(ROOT, 'docs', 'backtest_results.json');
const FIRMS_FILE = path.join(ROOT, 'src', 'data', 'firms_replay.json');
const WEEKS_FILE = path.join(ROOT, 'src', 'data', 'season_weeks.json');

const WEATHER_START = '2026-08-15';
const STUDY_START = '2026-09-01';
// Extended for v0.2 as pre-registered in docs/VALIDATION.md ("v0.2 pre-registered method").
const STUDY_END = '2026-12-12';
const TIMEZONE = 'America/Lima';
const RADIUS_KM = 10;
const WEATHER_VARIABLES = [
  'temperature_2m',
  'relative_humidity_2m',
  'wind_speed_10m',
  'precipitation',
  'wind_gusts_10m',
  'vapour_pressure_deficit',
];

const refresh = process.argv.includes('--refresh');
const retrievedAt = new Date().toISOString();

function fail(message) {
  throw new Error(message);
}

function validateResponse(data, label) {
  const hourly = data && data.hourly;
  if (!hourly || !Array.isArray(hourly.time)) fail('Invalid hourly response for ' + label + '.');
  const count = hourly.time.length;
  for (const variable of WEATHER_VARIABLES) {
    if (!Array.isArray(hourly[variable]) || hourly[variable].length !== count) {
      fail('Missing or mismatched ' + variable + ' series for ' + label + '.');
    }
  }
  if (data.timezone !== TIMEZONE) {
    fail('Expected timezone ' + TIMEZONE + ' for ' + label + '; received ' + (data.timezone || 'none') + '.');
  }
  return data;
}

async function getWeather(community) {
  const cacheFile = path.join(CACHE_DIR, community.id + '_' + WEATHER_START + '_' + STUDY_END + '.json');
  if (!refresh) {
    try {
      const cached = JSON.parse(await readFile(cacheFile, 'utf8'));
      console.log('Using cached archive response: ' + community.name);
      return validateResponse(cached, community.name);
    } catch (error) {
      if (error.code !== 'ENOENT') throw error;
    }
  }

  const url = new URL('https://archive-api.open-meteo.com/v1/archive');
  url.search = new URLSearchParams({
    latitude: String(community.lat),
    longitude: String(community.lon),
    start_date: WEATHER_START,
    end_date: STUDY_END,
    hourly: WEATHER_VARIABLES.join(','),
    timezone: TIMEZONE,
    temperature_unit: 'celsius',
    wind_speed_unit: 'kmh',
    precipitation_unit: 'mm',
  }).toString();

  console.log('Downloading historical weather: ' + community.name);
  const response = await fetch(url, { headers: { accept: 'application/json' } });
  if (!response.ok) {
    fail('Open-Meteo returned HTTP ' + response.status + ' for ' + community.name + ': ' + await response.text());
  }
  const raw = await response.text();
  const data = validateResponse(JSON.parse(raw), community.name);
  await writeFile(cacheFile, raw + '\n', 'utf8');
  return data;
}

function hourlyRecords(response) {
  const h = response.hourly;
  return h.time.map((localTime, i) => {
    const localHour = Number(localTime.slice(11, 13));
    const date = localTime.slice(0, 10);
    // Lima stays UTC−05:00. Preserve local wall time for hour selection and
    // attach the offset so daysSinceRain sees correct elapsed time.
    const time = date + 'T' + String(localHour).padStart(2, '0') + ':00:00-05:00';
    return {
      time,
      localDate: date,
      localHour,
      temp: h.temperature_2m[i],
      rh: h.relative_humidity_2m[i],
      wind: h.wind_speed_10m[i],
      precip: h.precipitation[i],
      gust: h.wind_gusts_10m[i],
      vpd: h.vapour_pressure_deficit[i],
    };
  });
}

function firmsLocalDate(hotspot) {
  const hhmm = String(hotspot.acq_time).padStart(4, '0');
  if (!/^\d{4}$/.test(hhmm)) fail('Invalid FIRMS acquisition time for ' + hotspot.id + '.');
  const utcMillis = Date.parse(
    hotspot.acq_date + 'T' + hhmm.slice(0, 2) + ':' + hhmm.slice(2, 4) + ':00Z',
  );
  if (!Number.isFinite(utcMillis)) fail('Invalid FIRMS acquisition date for ' + hotspot.id + '.');
  const parts = Object.fromEntries(new Intl.DateTimeFormat('en-CA', {
    timeZone: TIMEZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(new Date(utcMillis)).map(part => [part.type, part.value]));
  return parts.year + '-' + parts.month + '-' + parts.day;
}
function dateRange(start, end) {
  const dates = [];
  const cursor = new Date(start + 'T00:00:00Z');
  const last = new Date(end + 'T00:00:00Z');
  while (cursor <= last) {
    dates.push(cursor.toISOString().slice(0, 10));
    cursor.setUTCDate(cursor.getUTCDate() + 1);
  }
  return dates;
}

function distanceKm(aLat, aLon, bLat, bLon) {
  const toRadians = degrees => degrees * Math.PI / 180;
  const dLat = toRadians(bLat - aLat);
  const dLon = toRadians(bLon - aLon);
  const lat1 = toRadians(aLat);
  const lat2 = toRadians(bLat);
  const a = Math.sin(dLat / 2) ** 2
    + Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLon / 2) ** 2;
  return 6371.0088 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

function mean(values) {
  if (!values.length) return null;
  return Number((values.reduce((sum, value) => sum + value, 0) / values.length).toFixed(2));
}

function difference(withHotspots, withoutHotspots) {
  if (!withHotspots.length || !withoutHotspots.length) return null;
  return Number((mean(withHotspots) - mean(withoutHotspots)).toFixed(2));
}

function isHighOrVeryHigh(day) {
  return day.level === 'High' || day.level === 'Very high';
}

function confusionMatrix(hotspotDays, noHotspotDays) {
  const highHotspot = hotspotDays.filter(isHighOrVeryHigh);
  const highNoHotspot = noHotspotDays.filter(isHighOrVeryHigh);
  return {
    highOrVeryHigh: { hotspot: highHotspot.length, noHotspot: highNoHotspot.length },
    lowOrModerate: {
      hotspot: hotspotDays.length - highHotspot.length,
      noHotspot: noHotspotDays.length - highNoHotspot.length,
    },
  };
}

function summarizeCommunity(community, response, hotspots, dates) {
  const hours = hourlyRecords(response);
  const byDate = new Map();
  for (const hour of hours) {
    if (!byDate.has(hour.localDate)) byDate.set(hour.localDate, []);
    byDate.get(hour.localDate).push(hour);
  }

  const nearbyByDate = new Map();
  let nearbyDetections = 0;
  for (const hotspot of hotspots) {
    const distance = distanceKm(community.lat, community.lon, hotspot.latitude, hotspot.longitude);
    if (distance <= RADIUS_KM) {
      nearbyDetections += 1;
      const localDate = firmsLocalDate(hotspot);
      nearbyByDate.set(localDate, (nearbyByDate.get(localDate) || 0) + 1);
    }
  }

  const days = dates.map(date => {
    const daylightHours = (byDate.get(date) || [])
      .filter(hour => hour.localHour >= 6 && hour.localHour < 17);
    const scoredHours = daylightHours.map(hour => {
      const dry = daysSinceRain(hours, new Date(hour.time).getTime());
      return { risk: hourlyRisk(hour, dry.days, dry.atLeast) };
    }).filter(item => item.risk.score != null);

    const peak = scoredHours.reduce(
      (best, item) => !best || item.risk.score > best.risk.score ? item : best,
      null,
    );
    const dailyMax = peak ? peak.risk.score : null;
    const v02 = dailyIndices(byDate.get(date) || [], date);
    return {
      ffwi: v02.ffwi.value,
      angstrom: v02.angstrom.value,
      vpd: v02.vpd.value,
      gust: v02.gust.value,
      agreement: v02.agreement.available === 4 ? v02.agreement.high : null,
      high: { ffwi: v02.ffwi.high, angstrom: v02.angstrom.high, vpd: v02.vpd.high, gust: v02.gust.high },
      date,
      dailyMax,
      level: dailyMax == null ? null : riskLevel(dailyMax),
      hotspot: (nearbyByDate.get(date) || 0) > 0,
      hotspotDetections: nearbyByDate.get(date) || 0,
      scoredHours: scoredHours.length,
    };
  });

  const scored = days.filter(day => day.dailyMax != null);
  const hotspotDays = scored.filter(day => day.hotspot);
  const noHotspotDays = scored.filter(day => !day.hotspot);
  const highHotspotDays = hotspotDays.filter(isHighOrVeryHigh);

  const missingValueCounts = Object.fromEntries(WEATHER_VARIABLES.map(variable => [
    variable,
    response.hourly[variable].filter(value => value == null).length,
  ]));

  return {
    community: community.name,
    communityId: community.id,
    coordinates: { latitude: community.lat, longitude: community.lon, approximateDistrictCapital: true },
    weatherGrid: {
      latitude: response.latitude,
      longitude: response.longitude,
      requestedPointOffsetKm: Number(distanceKm(community.lat, community.lon, response.latitude, response.longitude).toFixed(2)),
      elevationM: response.elevation,
      hourlyRows: hours.length,
      missingValues: missingValueCounts,
    },
    firmsDetectionsWithin10Km: nearbyDetections,
    days,
    metrics: {
      communityDays: days.length,
      scoredDays: scored.length,
      unscoredDays: days.length - scored.length,
      hotspotDays: hotspotDays.length,
      noHotspotDays: noHotspotDays.length,
      meanDailyMaxWithHotspots: mean(hotspotDays.map(day => day.dailyMax)),
      meanDailyMaxWithoutHotspots: mean(noHotspotDays.map(day => day.dailyMax)),
      meanDifferenceHotspotMinusNoHotspot: difference(hotspotDays.map(day => day.dailyMax), noHotspotDays.map(day => day.dailyMax)),
      hotspotDaysHighOrVeryHigh: highHotspotDays.length,
      shareHotspotDaysHighOrVeryHigh: hotspotDays.length
        ? Number((highHotspotDays.length / hotspotDays.length).toFixed(4))
        : null,
      confusionMatrix: confusionMatrix(hotspotDays, noHotspotDays),
    },
  };
}

function combine(communityResults) {
  const days = communityResults.flatMap(result => result.days);
  const scored = days.filter(day => day.dailyMax != null);
  const hotspotDays = scored.filter(day => day.hotspot);
  const noHotspotDays = scored.filter(day => !day.hotspot);
  const highHotspotDays = hotspotDays.filter(isHighOrVeryHigh);

  return {
    communityDays: days.length,
    scoredCommunityDays: scored.length,
    unscoredCommunityDays: days.length - scored.length,
    hotspotCommunityDays: hotspotDays.length,
    noHotspotCommunityDays: noHotspotDays.length,
    meanDailyMaxWithHotspots: mean(hotspotDays.map(day => day.dailyMax)),
    meanDailyMaxWithoutHotspots: mean(noHotspotDays.map(day => day.dailyMax)),
    meanDifferenceHotspotMinusNoHotspot: difference(hotspotDays.map(day => day.dailyMax), noHotspotDays.map(day => day.dailyMax)),
    hotspotDaysHighOrVeryHigh: highHotspotDays.length,
    shareHotspotDaysHighOrVeryHigh: hotspotDays.length
      ? Number((highHotspotDays.length / hotspotDays.length).toFixed(4))
      : null,
    confusionMatrix: confusionMatrix(hotspotDays, noHotspotDays),
  };
}

// v0.2 pre-registered metrics. "Fire-prone direction" is higher for every index except Ångström (lower).
const V02 = [
  { key: 'v01', value: (d) => d.dailyMax, high: (d) => (d.dailyMax == null ? null : isHighOrVeryHigh(d)), lowerIsDrier: false },
  { key: 'ffwi', value: (d) => d.ffwi, high: (d) => d.high.ffwi, lowerIsDrier: false },
  { key: 'angstrom', value: (d) => d.angstrom, high: (d) => d.high.angstrom, lowerIsDrier: true },
  { key: 'vpd', value: (d) => d.vpd, high: (d) => d.high.vpd, lowerIsDrier: false },
  { key: 'gust', value: (d) => d.gust, high: (d) => d.high.gust, lowerIsDrier: false },
  { key: 'agreement', value: (d) => d.agreement, high: (d) => (d.agreement == null ? null : d.agreement >= 2), lowerIsDrier: false },
];

function auc(pos, neg, lowerIsDrier) {
  if (!pos.length || !neg.length) return null;
  let wins = 0;
  for (const p of pos) for (const n of neg) {
    const a = lowerIsDrier ? -p : p; const b = lowerIsDrier ? -n : n;
    wins += a > b ? 1 : a === b ? 0.5 : 0;
  }
  return Number((wins / (pos.length * neg.length)).toFixed(3));
}

function v02Metrics(days) {
  const ratio = (a, b) => (b ? Number((a / b).toFixed(4)) : null);
  return Object.fromEntries(V02.map(({ key, value, high, lowerIsDrier }) => {
    const ok = days.filter((d) => value(d) != null && high(d) != null);
    const pos = ok.filter((d) => d.hotspot); const neg = ok.filter((d) => !d.hotspot);
    return [key, {
      communityDays: ok.length,
      missing: days.length - ok.length,
      shareHigh: ratio(ok.filter(high).length, ok.length),
      meanOnHotspotDays: mean(pos.map(value)),
      meanOnNoHotspotDays: mean(neg.map(value)),
      hitRate: ratio(pos.filter(high).length, pos.length),
      falseAlarmRate: ratio(neg.filter(high).length, neg.length),
      auc: auc(pos.map(value), neg.map(value), lowerIsDrier),
    }];
  }));
}

async function main() {
  await mkdir(CACHE_DIR, { recursive: true });
  const replay = JSON.parse(await readFile(FIRMS_FILE, 'utf8'));
  if (!Array.isArray(replay.hotspots)) fail('FIRMS replay has no hotspots array.');

  const dates = dateRange(STUDY_START, STUDY_END);
  const results = [];
  const calcaWeather = {};
  for (const community of COMMUNITIES) {
    const weather = await getWeather(community);
    if (community.id === 'calca') calcaWeather.response = weather;
    results.push(summarizeCommunity(community, weather, replay.hotspots, dates));
  }

  const hotspotCommunityDays = results.reduce(
    (sum, result) => sum + result.metrics.hotspotDays,
    0,
  );
  const output = {
    title: 'Exploratory sanity check — not a validation',
    generatedAt: retrievedAt,
    studyPeriod: { start: STUDY_START, end: STUDY_END, daysPerCommunity: dates.length },
    weatherLookbackPeriod: { start: WEATHER_START, end: STUDY_END },
    data: {
      weatherSource: 'Open-Meteo Historical Weather API archive endpoint',
      weatherEndpoint: 'https://archive-api.open-meteo.com/v1/archive',
      weatherTimeZone: TIMEZONE,
      weatherVariables: WEATHER_VARIABLES,
      weatherUnits: { temperature_2m: '°C', relative_humidity_2m: '%', wind_speed_10m: 'km/h', precipitation: 'mm' },
      weatherRetrievedAt: retrievedAt,
      firmsSource: replay.source || (replay.metadata && replay.metadata.source) || 'NASA FIRMS',
      firmsReplayFile: 'src/data/firms_replay.json',
      firmsReplayDateRange: (replay.metadata && replay.metadata.dateRange) || null,
      firmsAcquisitionTime: 'UTC, converted to America/Lima for daily grouping',
      firmsDetectionsInReplay: replay.hotspots.length,
      firmsProducts: (replay.metadata && replay.metadata.products) || [],
      communitySource: 'src/data/communities.js; approximate district-capital coordinates',
      hotspotCommunityDays,
    },
    method: {
      eventDefinition: 'A community-day is a hotspot day when one or more replay detections are within 10 km of that community point on the same America/Lima calendar date; FIRMS UTC acquisition dates and times are converted before grouping.',
      timeWindow: 'Daily maximum is computed from hourly records at 06:00 through 16:00 local time (the 17:00 boundary is exclusive).',
      indicator: 'The unchanged src/engine/risk.js hourlyRisk formula is applied to each hour; dry days come from daysSinceRain using all available prior archive hours.',
      rainThreshold: 'daysSinceRain counts precipitation >= 1 mm; archive lookback begins 2026-08-15, so values without a rain record are lower bounds over the available history.',
      highThreshold: 'High/Very high is determined by the level returned from src/engine/risk.js for the daily maximum.',
      tableUnit: 'Community-days. The same detection may match more than one 10 km community radius; this is not a count of independent fires.',
      comparison: 'Descriptive means and a 2x2 table only; no machine learning, causal claim, confidence interval, or weight fitting.',
    },
    overall: combine(results),
    v02PreRegistered: {
      note: 'Thresholds fixed in docs/VALIDATION.md before computing: FFWI >= 50, Angstrom <= 2.5, VPD >= 2.7 kPa, gust Beaufort >= 6 (>= 39 km/h), v0.1 High/Very high, agreement >= 2 of 4. AUC = P(hotspot day more fire-prone than no-hotspot day), ties 0.5. Not tuned.',
      overall: v02Metrics(results.flatMap((r) => r.days)),
      byCommunity: Object.fromEntries(results.map((r) => [r.communityId, v02Metrics(r.days)])),
    },
    communities: results,
  };

  // "After the headlines" chart: all replay detections per Monday-start week (Lima dates) and weekly rain at Calca.
  const weekOf = (ymd) => { const d = new Date(ymd + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() - ((d.getUTCDay() + 6) % 7)); return d.toISOString().slice(0, 10); };
  const weeks = [...new Set(dates.map(weekOf))].map((week) => ({ week, hotspots: 0, rainCalcaMm: 0 }));
  const byWeek = new Map(weeks.map((w) => [w.week, w]));
  for (const h of replay.hotspots) { const w = byWeek.get(weekOf(firmsLocalDate(h))); if (w) w.hotspots += 1; }
  for (const r of hourlyRecords(calcaWeather.response)) { const w = r.localDate >= STUDY_START && byWeek.get(weekOf(r.localDate)); if (w && r.precip != null) w.rainCalcaMm += r.precip; }
  weeks.forEach((w) => { w.rainCalcaMm = Number(w.rainCalcaMm.toFixed(1)); });
  await writeFile(WEEKS_FILE, JSON.stringify({
    note: 'Generated by scripts/backtest.mjs. Hotspots: all NASA FIRMS VIIRS detections in src/data/firms_replay.json (whole replay area), grouped by Monday-start week in Lima time. Rain: Open-Meteo archive, Calca grid point, weekly sum. One season only. No Suomi NPP data from 3 November.',
    period: { start: STUDY_START, end: STUDY_END },
    weeks,
  }, null, 2) + '\n', 'utf8');

  await writeFile(RESULTS_FILE, JSON.stringify(output, null, 2) + '\n', 'utf8');
  console.log('Saved ' + path.relative(ROOT, RESULTS_FILE) + '.');
  console.log(JSON.stringify({
    overall: output.overall,
    v02: output.v02PreRegistered.overall,
    communities: output.communities.map(({ community, metrics }) => ({ community, ...metrics })),
  }, null, 2));
}

main().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
