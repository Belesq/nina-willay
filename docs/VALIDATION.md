# Exploratory sanity check — not a validation

This is a descriptive comparison of the experimental weather indicator with the NASA FIRMS replay for five approximate Sacred Valley community points. It is not a forecast evaluation, fire-outcome study, or evidence that the indicator prevents escaped fires.

Results were generated from the raw Open-Meteo archive responses on 12 December 2026. The machine-readable output, including all 305 community-day scores and event labels, is in [backtest_results.json](backtest_results.json). To reproduce the analysis, run `node scripts/backtest.mjs` from the repository root. The script reuses cached raw API responses; pass `--refresh` to download them again. Cache files are ignored by scripts/.gitignore and are not committed.

## Method

- Study period: 1 September–31 October 2026, matching the FIRMS replay date range. This gives 61 dates for each of five communities, or 305 community-days.
- Weather lookback: 15 August–31 October 2026, requested separately for each community point from the [Open-Meteo Historical Weather API](https://open-meteo.com/en/docs/historical-weather-api) archive endpoint. Hourly fields were temperature, relative humidity, 10 m wind speed, and precipitation; timezone America/Lima; units °C, %, km/h, and mm.
- The API returned 1,872 hourly rows per point with no missing values in the four requested fields. Open-Meteo resolves each requested coordinate to a model grid point; offsets from the requested community coordinates ranged from 5.52 km to 12.77 km. The requested and returned points are recorded in the JSON results.
- Risk: for each hour from 06:00 through 16:00 local time, the script calls the unchanged `hourlyRisk` function from src/engine/risk.js. It calls `daysSinceRain` on the same archive up to that hour; the engine counts an hour with at least 1 mm precipitation as rain. The daily maximum is the largest non-missing hourly score, and its High/Very high label comes from the engine. The 17:00 boundary is exclusive.
- Event label: a community-day is marked as a hotspot day if at least one FIRMS replay detection is within 10 km of the community point on that same America/Lima calendar date. FIRMS acquisition date and time are UTC, so the script converts each timestamp to America/Lima before grouping [NASA field reference](https://appliedsciences.nasa.gov/sites/default/files/2020-11/WildlandFire_NRTa.pdf). The daily comparison is binary; detection time of day is not matched to the 06:00–17:00 risk window.
- The 2x2 table counts community-days. Overlapping 10 km circles mean the same satellite detection can contribute to more than one community-day. A day with no FIRMS detection is not evidence that no burn or fire occurred.

The unchanged formula in [src/engine/risk.js](../src/engine/risk.js) is 0.45 × min(100, wind_kmh / 30 × 100) + 0.35 × (100 − relative_humidity_pct) + 0.20 × min(100, dry_days / 15 × 100). The engine rounds its components and score. Temperature is downloaded but is not an input to this indicator. The backtest does not alter or tune the weights. No machine learning, causal analysis, confidence intervals, or threshold search was used.

## Data sources

- [Open-Meteo Historical Weather API documentation](https://open-meteo.com/en/docs/historical-weather-api) and [archive endpoint](https://archive-api.open-meteo.com/v1/archive). The archive provides gridded historical weather estimates; it is not a set of local station measurements.
- [NASA FIRMS VIIRS 375 m active-fire data](https://www.earthdata.nasa.gov/data/instruments/viirs/near-real-time-data/viirs-i-band-375-m-active-fire-data), [VIIRS Fire and Thermal Anomalies product notes](https://firms.modaps.eosdis.nasa.gov/content/descriptions/FIRMS_VIIRS_Firehotspots.html), [FIRMS notes on missed detections](https://firms.modaps.eosdis.nasa.gov/alerts/notes.php), and the [NASA active-fire data field reference](https://appliedsciences.nasa.gov/sites/default/files/2020-11/WildlandFire_NRTa.pdf). This replay contains 621 detections from VIIRS SNPP, NOAA-20, and NOAA-21. Its acquisition timestamps are UTC.
- Community coordinates: [INEI, Compendio Estadístico Cusco 2025, Table 1.2](https://www.inei.gob.pe/media/MenuRecursivo/publicaciones_digitales/Est/CompDptal2025/Cusco2025.pdf), as cited in src/data/communities.js. They are approximate district-capital points.
- [IGP study on satellite heat spots in Cusco, source S9](https://repositorio.igp.gob.pe/bitstreams/0aa2be8d-5e17-4c55-b3e0-ffa59448c6d1/download), also listed in [docs/SOURCES.md](SOURCES.md).

## Results

All 305 community-days had a complete risk score. Forty-six were hotspot community-days and 259 were days without a nearby FIRMS detection. Means below are daily maximum indicator scores, not fire probabilities.

| Group | Community-days | Mean daily maximum |
| --- | ---: | ---: |
| With a FIRMS hotspot within 10 km | 46 | 66.22 |
| Without a FIRMS hotspot within 10 km | 259 | 58.28 |
| Difference (with minus without) | — | +7.94 |

| Daily maximum level | Hotspot day | No hotspot day | Total |
| --- | ---: | ---: | ---: |
| High / Very high | 46 | 222 | 268 |
| Low / Moderate | 0 | 37 | 37 |
| Total | 46 | 259 | 305 |

All 46 hotspot community-days (100%) had a High or Very high daily maximum. The indicator also classified 222 no-hotspot community-days as High or Very high; 268 of 305 days (87.9%) fell in that category. In this sample, the broad high category does not distinguish most no-detection days from hotspot days. A FIRMS hotspot is a satellite thermal detection, not an escaped-fire label.

| Community | Hotspot days / 61 | Mean max with hotspot | Mean max without hotspot | Difference | Hotspot days High / Very high |
| --- | ---: | ---: | ---: | ---: | ---: |
| Calca | 7 | 64.00 | 53.19 | +10.81 | 7 / 7 |
| Pisac | 3 | 59.67 | 52.19 | +7.48 | 3 / 3 |
| Urubamba | 16 | 64.88 | 61.02 | +3.86 | 16 / 16 |
| Ollantaytambo | 3 | 72.33 | 61.48 | +10.85 | 3 / 3 |
| Chinchero | 17 | 68.47 | 65.55 | +2.92 | 17 / 17 |

| Community | Open-Meteo grid offset from requested point |
| --- | ---: |
| Calca | 8.43 km |
| Pisac | 5.92 km |
| Urubamba | 5.52 km |
| Ollantaytambo | 12.77 km |
| Chinchero | 7.82 km |

## Limitations

- VIIRS provides intermittent, not continuous, observations: nominal local overpasses are about 01:30 and 13:30 for Suomi NPP; NOAA-20 is offset by roughly 50 minutes, and the replay also includes NOAA-21. Detection timing is biased toward those observation windows; a burn can begin and end between passes. See the [NASA FIRMS VIIRS product notes](https://firms.modaps.eosdis.nasa.gov/content/descriptions/FIRMS_VIIRS_Firehotspots.html) and [NASA FIRMS FAQ](https://forum.earthdata.nasa.gov/viewtopic.php?sid=065c18733ced18d2e29c1090cae019b3&t=5189).
- In this agricultural setting, hotspots are likely mostly the burns themselves: people choose when to burn. FIRMS does not label whether a burn stayed controlled or escaped, so these detections are not escaped-fire outcomes.
- Small burns are often missed by satellite products. IGP source S9 reports high omission for burned areas of 1–5 hectares and recommends combining satellite data with local reports; NASA also notes that short-lived, cloud-obscured, or too-small fires can go undetected.
- Community locations are approximate district-capital points, not the fields where people burn. Weather is gridded, and the API-selected grid points were 5.52–12.77 km from the requested points in this run.
- The study covers one season and five points. Community-days are spatially overlapping and not independent observations. Correlation is not validation.
- FIRMS absence is not a verified no-fire label; a detection is not proof of an escaped fire. The comparison is only a sanity check against satellite detection days.
- The lookback starts on 15 August. If no >=1 mm rain hour appears in the available history before an evaluated hour, `daysSinceRain` returns a lower bound based on the available lookback, not the true duration since the last rain.
- This comparison is descriptive and retrospective. It does not establish predictive skill, safety, or a causal relationship. We did not tune the weights to this season.
