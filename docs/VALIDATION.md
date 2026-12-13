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
- [NASA FIRMS VIIRS 375 m active-fire data](https://www.earthdata.nasa.gov/data/instruments/viirs/near-real-time-data/viirs-i-band-375-m-active-fire-data), [VIIRS Fire and Thermal Anomalies product notes](https://firms.modaps.eosdis.nasa.gov/content/descriptions/FIRMS_VIIRS_Firehotspots.html), [FIRMS notes on missed detections](https://firms.modaps.eosdis.nasa.gov/alerts/notes.php), and the [NASA active-fire data field reference](https://appliedsciences.nasa.gov/sites/default/files/2020-11/WildlandFire_NRTa.pdf). This replay contains 621 detections from VIIRS in 1 September–31 October (671 in the full replay to 12 December) SNPP, NOAA-20, and NOAA-21. Its acquisition timestamps are UTC.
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

## v0.2 pre-registered method

**Written on 13 December 2026 at 00:50 Lima time (05:50 UTC), before computing any of the indices below on any data.** This section is committed alone, before the code that computes them. Its purpose is to fix the indices, thresholds and metrics in advance, so that we cannot choose them after seeing the results. The v0.1 formula stays frozen and keeps being shown.

### Indices and published thresholds

Each index gets one daily value per community-day, computed from Open-Meteo hourly data for 06:00–17:00 Lima time (17:00 exclusive, as in v0.1).

| Index | Daily value | "High" category (fixed in advance) | Source of the threshold |
|---|---|---|---|
| v0.1 (frozen) | Daily maximum of the hourly score | Engine level High or Very high | Our own unvalidated heuristic (unchanged) |
| Fosberg Fire Weather Index (FFWI; Fosberg 1978) | Daily maximum of the hourly FFWI from temperature, relative humidity and 10 m wind (converted to °F and mph), capped at 100 | FFWI ≥ 50 | NOAA Storm Prediction Center: values of 50 or more generally appear significant. This is an empirical reference, not a formal category. |
| Ångström index (Ångström 1949) | I = RH/20 + (27 − T)/10, with the day's minimum RH and maximum T | I ≤ 2.5 ("favourable" or "very favourable" for fire occurrence) | Published classes: > 4.0 unlikely; 2.5–4.0 unfavourable; 2.0–2.5 favourable; ≤ 2.0 very favourable |
| Vapour pressure deficit (VPD) | Daily maximum hourly VPD (kPa, Open-Meteo `vapour_pressure_deficit`) | VPD ≥ 2.7 kPa | Clarke et al. (2022): median daily-maximum VPD above which fire probability exceeds 50% in tropical and subtropical forests. Bands shown in the app: < 1.3 low, 1.3–2.7 elevated, ≥ 2.7 high (1.3 kPa is the same study's temperate/boreal value). No threshold exists for Andean montane grassland, so this is a borrowed reference. |
| Wind gusts | Daily maximum hourly gust (km/h) | Beaufort 6 or more (≥ 39 km/h, "strong breeze") | WMO Beaufort scale |

Shown in the app but **not** used in the agreement count or the metrics, because we found no published threshold: topsoil moisture (Open-Meteo `soil_moisture_0_to_1cm` in live mode; the archive only offers 0–7 cm, so it is shown as not available in replay mode) and the 7-day sum of FAO reference evapotranspiration minus rain (mm).

- **Agreement line:** "N of 4 published indices indicate high conditions", counting FFWI, Ångström, VPD and gusts with the thresholds above.
- **Seasonal percentile (live mode only):** for v0.1 and FFWI, the share of the previous 30 days at the same place whose afternoon maximum (12:00–17:00) is strictly lower than today's. Days without data are skipped and the number of days used is shown.

### Backtest (stage 3)

- Period: 1 September–12 December 2026 (103 days × 5 communities = 515 community-days), Open-Meteo archive API, same five points as v0.1.
- Event label: unchanged from v0.1 (at least one FIRMS replay detection within 10 km on the same Lima calendar date).
- Metrics for each index, all reported whatever they show:
  1. % of community-days in the "high" category;
  2. mean daily value on hotspot days vs no-hotspot days;
  3. hit rate = high days among hotspot days / hotspot days;
  4. false-alarm rate = high days among no-hotspot days / no-hotspot days;
  5. simple AUC = probability that a random hotspot day has a more fire-prone value than a random no-hotspot day (Mann–Whitney, ties count 0.5; for Ångström, lower is more fire-prone).
- The same metrics for the agreement count (0–4), with "high" meaning 2 or more.
- Commitments: no threshold, window or index is changed after seeing these results; no index is added or dropped; missing API values are counted and reported; results go into this file and `backtest_results.json` as they come out.
- Known limits that apply in advance: one season, five overlapping points, FIRMS detections are mostly the burns themselves (not escaped fires), and absence of a detection is not a verified no-fire label. Any result is descriptive, not a validation.

## v0.2 results (run on 13 December 2026, exactly as pre-registered)

Run with `node scripts/backtest.mjs` after the pre-registration commit. Period 1 September–12 December 2026, 5 points × 103 days = **515 community-days**, of which **48 are hotspot days** and 467 are not. No API value was missing for any index. Full numbers per community are in [backtest_results.json](backtest_results.json) under `v02PreRegistered`. That file now holds this extended run; the v0.1 tables above describe the earlier 1 September–31 October run.

| Index (high = pre-registered threshold) | % of days high | Mean, hotspot days | Mean, no-hotspot days | Hit rate | False-alarm rate | AUC |
|---|---:|---:|---:|---:|---:|---:|
| v0.1 (High or Very high) | 69.1% | 65.83 | 51.16 | 100% (48/48) | 66.0% | 0.81 |
| Fosberg FFWI (≥ 50) | 0.0% | 22.07 | 15.79 | 0% | 0% | 0.79 |
| Ångström (≤ 2.5) | 80.2% | 1.36 | 1.92 | 95.8% | 78.6% | 0.72 |
| VPD (≥ 2.7 kPa) | 14.4% | 2.31 | 1.98 | 29.2% | 12.9% | 0.67 |
| Gust (Beaufort ≥ 6) | 48.2% | 45.44 | 38.41 | 77.1% | 45.2% | 0.72 |
| Agreement (≥ 2 of 4) | 45.0% | 2.02 | 1.37 | 79.2% | 41.5% | 0.72 |

AUC: the chance that a random hotspot day has a more fire-prone value than a random no-hotspot day (0.5 = no better than chance). For Ångström, lower counts as more fire-prone.

**What this shows, honestly:**

- Every index is, on average, more fire-prone on hotspot days than on other days (AUC 0.67–0.81). Most hotspots in this valley are the burns themselves, and people choose dry, sunny afternoons to burn, so this partly measures *when people burn*, not *when fires escape*.
- **None of the published thresholds fits this place.** FFWI never reached 50 on any of the 515 days: the threshold is calibrated for US conditions. Ångström called 80% of days "favourable for fire", so it barely separates days. The VPD threshold is borrowed from tropical forests and is high on only 14% of days, missing most hotspot days.
- v0.1 flagged all 48 hotspot days but also two thirds of the others. A warning that is "high" on 69% of days is not a useful alarm by itself; this is why the app leads with *hours to avoid within a day* (the afternoon peak vs the early-morning low) rather than with a yes/no for the day.
- As committed, **we did not change any threshold after seeing these results.** Local thresholds would need a separate pre-registered study with escaped-fire records, which do not exist in FIRMS.
- Limits: one season, five overlapping 10 km circles (not independent), 48 positive days only, FIRMS detections are mostly intended burns, absence of a detection is not a verified no-fire day, and from 3 November the replay has no Suomi NPP data (fewer satellite passes), while the rainy season also starts. Descriptive only, not a validation.

## v0.3 pre-registered method (calibrated probability of a satellite detection)

**Written on 13 December 2026 at 01:20 Lima time (06:20 UTC), before downloading any training data, fitting anything, or looking at any 2023–2026 numbers.** This section is committed alone, before the scripts that build the data and fit the model. v0.1 stays frozen and shown; v0.2 indices stay as they are.

### Target

For one community point and one America/Lima calendar day: **1 if at least one VIIRS active-fire detection lies within 10 km (haversine) of the community point, otherwise 0**. Detections come from the NASA FIRMS area API for the same bounding box as the replay (west −72.4, south −13.6, east −71.7, north −13.1), from all VIIRS satellites available on that date (Suomi NPP, NOAA-20, NOAA-21). For each satellite and date we use the standard-processing (SP) product where the FIRMS data-availability endpoint lists it, otherwise near-real-time (NRT). All confidence levels are kept. FIRMS UTC acquisition times are converted to Lima time before grouping by day. The target is a **satellite detection of fire activity**, which in this valley is mostly intended burning; it is not an escaped-fire label, and absence of a detection is not a verified no-fire day.

### Data split (fixed now)

- **Training:** 1 August–12 December of 2023, 2024 and 2025, for the five community points (5 × 134 × 3 = 2,010 community-days).
- **Test:** 1 September–12 December 2026 (5 × 103 = 515 community-days), built with the same script and the same sources. The test set is used **once**, after the model is fixed, and never for fitting, choosing features, choosing the penalty, or choosing bins.
- Community-days with any missing feature are excluded, and the count is reported.

### Features (exactly five, chosen now)

Computed from Open-Meteo historical archive hourly data at each community point (America/Lima, km/h), with the same formulas as `src/engine/indices.js`:

1. `ffwi_pm`: maximum hourly Fosberg FFWI, 12:00–17:00;
2. `rh_min`: minimum relative humidity, 06:00–17:00;
3. `gust_max`: maximum wind gust, 06:00–17:00;
4. `dry_days`: days since the last hour with ≥ 1 mm precipitation, measured at 12:00, with weather from 1 July of the same year, capped at 60;
5. `vpd_pm`: maximum vapour pressure deficit, 12:00–17:00.

No community indicator, no interaction terms, no date or season term.

### Model (fixed now, no tuning)

Logistic regression on features standardized with the **training** mean and standard deviation. L2 penalty with **λ = 1** on the standardized coefficients (intercept not penalized); objective = sum of log-loss + (λ/2)·Σw². Fitted by Newton–Raphson until the change in coefficients is below 1e−8. λ is not tuned, and there is no cross-validation search.

### Metrics on the 2026 test set (computed once)

- **AUC** (Mann–Whitney, ties 0.5);
- **Brier score**;
- **Brier skill score** BSS = 1 − Brier / Brier_clim, where Brier_clim uses a constant prediction equal to the **training base rate** (all communities pooled);
- **Reliability in 5 bins:** quintiles of the predicted probability on the test set; for each bin, n, mean predicted probability and observed frequency;
- **95% intervals** for AUC, Brier and BSS by bootstrap over **dates** (all five communities of a date resampled together, because they share weather and overlapping 10 km circles), 2,000 resamples, fixed seed 2026, percentile method.

### Decision rule (fixed now)

- If the test **BSS point estimate is > 0**, the app shows the model's probability in Today and in the Telegram report, next to the per-community training base rate ("season average") and the test AUC and Brier, with the caveat that detections mostly reflect burning activity, not whether a fire escapes.
- If the test **BSS is ≤ 0**, the app does **not** show the probability: it keeps v0.2, and we report the result here, in the README and in CANNOT_DO_YET.
- Results are written here and in `backtest_results.json` whatever they show. Nothing in this section is changed after the test is run. If a bug is found after the test run, we fix it and report both runs.

### Known limits (stated in advance)

Three training seasons; five overlapping points; the satellite mix changes over time (NOAA-21 data begins during the training period; the 2026 test replay has no Suomi NPP after 2 November); gridded weather 5–13 km from the points; and the target measures burning activity, not fire escape. Any skill would be descriptive of this valley and period, not a validated forecast.

## v0.3 results (fitted once on 2023–2025, evaluated once on 2026)

Run on 13 December 2026 with `node scripts/build_training_set.mjs` then `node scripts/train_v03.mjs`, after the pre-registration commit. The data are in [`data/training.csv`](../data/training.csv) (derived features and detection counts only); the model is in [`src/engine/model_v03.json`](../src/engine/model_v03.json); everything is also under `v03PreRegistered` in [backtest_results.json](backtest_results.json).

- Training: 2,010 community-days (2023–2025, 1 Aug–12 Dec), 140 with a detection (base rate 7.0%; 34, 48 and 58 positive days in 2023, 2024 and 2025). Test: 515 community-days in 2026, 48 with a detection (9.3%), the same 48 as in the v0.2 check. No feature was missing.
- Product rule as pre-registered: SP through 31 August 2026 and NRT after it (Suomi NPP NRT ends on 2 November 2026); NOAA-21 SP starts on 1 March 2023.
- Fitted coefficients (per training SD, λ = 1): FFWI afternoon max +0.26, minimum RH −1.13, maximum gust +0.07, days since rain −0.21, VPD afternoon max −0.50; intercept −2.95. VPD and minimum RH are strongly related, so individual signs should not be read as causal effects.

| Test metric (2026) | Value | 95% interval (date bootstrap) |
|---|---:|---:|
| AUC | 0.797 | 0.735–0.850 |
| Brier score | 0.0770 | 0.0547–0.1007 |
| Brier score of climatology (training base rate 7.0%) | 0.0851 | — |
| **Brier skill score** | **0.095** | **0.037–0.143** |

Reliability on the 2026 test set (quintiles of the predicted probability, 103 community-days each):

| Bin | Mean predicted | Observed |
|---:|---:|---:|
| 1 | 2.0% | 0.0% |
| 2 | 3.6% | 4.9% |
| 3 | 5.4% | 2.9% |
| 4 | 8.8% | 12.6% |
| 5 | 20.9% | 26.2% |

**Decision (per the pre-registered rule):** test skill is above zero, so the app shows the model's probability in Today and in the Telegram report, next to the community's training base rate and these test numbers.

**What this does and does not mean:** the model ranks days by how likely a satellite is to see fire activity near a community about 80% of the time, and it beats a constant season average by about 10% in Brier score. It slightly under-predicts on the driest days of 2026 (observed 26% vs predicted 21% in the top bin), and 2026 had more detection days than the training average. The target is mostly burning that people chose to do, so a high value means "people are likely to burn and conditions allow it", not "a fire will escape". One test season, five overlapping points, with a satellite mix that changed over time.

## "Did we get yesterday right?" — pre-registered definition (written 13 Dec 2026, before computing any result)

This is a **forecast-verification check of the weather numbers in the message**, not a validation of fire risk.

**Unit:** one community, one Lima calendar day D, daylight hours 06:00–18:00.

**What was forecast:** the 05:00 forecast stored in Redis by the daily cron (`nw:fc:<date>:<community>`, 30-day expiry). For days without a stored forecast it is **reconstructed** from the Open-Meteo Previous Runs API: the `_previous_day1` variables (the model run issued about one day earlier) for day D, with the days before D taken from the observed series below. Reconstructed days are labelled "reconstruido".

**What happened ("observed"):** Open-Meteo's best estimate for the past hours of day D (forecast API with `past_days`, i.e. the latest model runs stitched together). It is **not a station measurement**: no public station data for these villages was found. This is stated next to the result.

**Three checks, fixed before looking:**
1. **Peak gust:** |forecast max gust − observed max gust| ≤ **10 km/h**.
2. **Lowest humidity:** |forecast min RH − observed min RH| ≤ **10 percentage points**.
3. **Hours to avoid fire:** the avoid-hours set is recomputed from the observed hours with the same rule (`avoidRanges`). Hit if both are "all day", or the Jaccard overlap of the two hour sets is ≥ **0.5**.

**Day hit ✔** = all three checks hit; otherwise ✘ (and the failed check is named). **Running record:** "N de M días" over every day of the last 30 with data, **misses included**; nothing is dropped.

**Satellite context (not part of the hit):** the number of NASA FIRMS detections within 10 km on day D is shown next to the result, because the forecast does not predict fires and a detection is not a confirmed fire.

**Not changed afterwards:** if the record turns out poor, it is shown as it is. Any change to the thresholds will be a new, dated section.

### Results, first computation (13 Dec 2026, last 30 days: 12 Nov – 12 Dec 2026, all reconstructed)

No 05:00 forecast had been stored yet, so all 30 days per community are reconstructed from `previous_day1`.

| Community | Days ✔ / total | Gust misses | Min RH misses | Avoid-hours misses |
|---|---|---|---|---|
| Calca | 7 / 30 | 23 | 2 | 3 |
| Pisac | 17 / 30 | 11 | 1 | 4 |
| Urubamba | 15 / 30 | 13 | 1 | 5 |
| Ollantaytambo | 15 / 30 | 13 | 1 | 5 |
| Chinchero | 3 / 30 | 25 | 3 | 9 |

**Reading:** humidity and the hours to avoid fire were mostly right; **the peak gust was the weak point** (the day-ahead model run usually forecast much weaker gusts than the later best estimate, e.g. Calca on 12 Dec: 22 vs 46 km/h). So a message's gust number should be read as a likely underestimate. Urubamba and Ollantaytambo share the same weather grid cell, so their records are identical. No FIRMS detections fell within 10 km of any community in these 30 days (rainy season). The app and the bot show this record, misses included, and it updates every day.

## "¿Acertamos ayer?" v1 rule: best_match vs multi-model maximum gust (13 Dec 2026)

Added after the v1 results above, which stay unchanged. Same pre-registered rule (gust ±10 km/h, minimum humidity ±10 points, avoid-hours overlap ≥ 0.5), same 30 days (13 Nov–12 Dec 2026), same observed side (Open-Meteo best estimate). Only the forecast changes:

- **best_match:** the previous-day forecast as published above.
- **multi-model max:** for every hour, the highest previous-day gust among the Open-Meteo models `best_match`, `gfs_seamless`, `icon_seamless` and `meteofrance_seamless`. `ecmwf_ifs025` is in the live range, but the Previous Runs API returned no history for it, so it is not in this check. The same maximum drives the new precautionary rule: an hour where any model forecasts gusts ≥ 39 km/h (Beaufort 6, the threshold pre-registered for v0.2) is never a lowest-spread hour.

Reproduce with `node scripts/validate_gusts.mjs 2026-12-13`.

| Community | Days right, best_match | Days right, multi-model max | Gust right (best_match → max) | Avoid hours right (best_match → max) | Mean gust error, km/h (forecast − observed) |
|---|---|---|---|---|---|
| Calca | 7/30 | 8/30 | 7 → 8 | 27 → 27 | −16 → −16 |
| Pisac | 17/30 | 25/30 | 19 → 29 | 26 → 27 | −7 → −2 |
| Urubamba | 15/30 | 14/30 | 17 → 17 | 25 → 24 | −8 → −8 |
| Ollantaytambo | 15/30 | 15/30 | 17 → 18 | 25 → 24 | −8 → −8 |
| Chinchero | 3/30 | 7/30 | 5 → 13 | 21 → 21 | −18 → −11 |

**What this shows, and what it does not.**
- Using the highest model gust helps a lot in Pisac and Chinchero and very little in Calca, where every model still forecasts gusts about 16 km/h weaker than the best estimate. In Urubamba and Ollantaytambo the precautionary rule costs one avoid-hours day.
- All models still underestimate gusts on average. Showing the range "X–Y km/h" is more honest than one number, but it does not fix this.
- The observed side is Open-Meteo's own best estimate, not a station, so this compares models with a model analysis. That is why we added one real station below.
- Thirty days, five nearby points (Urubamba and Ollantaytambo share a grid cell): this is a check, not a validation.

## One real station: Cusco airport (SPZO) METAR

`/api/station` reads the last 48 h of METAR reports for SPZO (Alejandro Velasco Astete airport, 3,249 m) from aviationweather.gov, cached 30 minutes. Wind and gusts come in knots (×1.852 → km/h); relative humidity is computed from temperature and dew point (Magnus formula). The web "¿Acertamos ayer?" block shows yesterday's 06:00–18:00 forecast for the airport (Open-Meteo previous-day best_match) next to what the station measured, labelled "estación real: aeropuerto de Cusco (no es el valle)". It is one station on a plateau about 20–30 km from the valley communities, it reports gusts only when they are notable (otherwise we use the sustained wind), and it is shown as context, not as a score.

## Local calibration source (future)

Willaq can answer "¿Viento fuerte ahora?" in Telegram each day. The web shows, next to the gust forecast, how many anonymous answers said "yes" today. These answers do not change the indicator. Once there are enough of them, they can calibrate the gust forecast per community (for example, how often a forecast of X km/h matched "viento fuerte" locally). That needs more answers than a pilot week will produce.
