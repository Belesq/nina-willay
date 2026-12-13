# What Nina Willay cannot do yet

This file mirrors the in-app "What Nina Willay cannot do yet" page (`src/components/CannotDoYet.jsx`). If a feature changes, edit both so they say the same thing.

## The risk indicator

- **It is experimental and unvalidated.** The weights (wind 0.45, low humidity 0.35, i.e. 100 minus relative humidity, dry days 0.20) are our assumptions. We did not calibrate them against real burn or fire outcomes.
- **In a first exploratory check**, every hotspot day scored High or Very high, but so did 88% of all days; the indicator is too broad and is not calibrated. See `docs/VALIDATION.md`.
- **Published indices do not fit this valley yet.** In a pre-registered check (1 Sep–12 Dec 2026), the Fosberg index never reached its US threshold of 50, Ångström was "high" on 80% of days, and the VPD threshold comes from tropical forests. Every index ranks hotspot days somewhat higher (AUC 0.67–0.81), but no threshold is calibrated for Andean grassland, and we have no escaped-fire records to calibrate one.
- **The v0.3 probability predicts satellite detections, not escaped fires.** It was trained on three seasons (2023–2025) at five points and tested on one (2026): AUC 0.80 (95% CI 0.73–0.85) for days with at least one VIIRS satellite detection within 10 km — mostly burning activity, not escaped fires; Brier skill 0.095. Detections are mostly burns people chose to do; small or short burns are missed; the satellite mix changed over time. In the app, days since rain can only look back 31 days (14 in the replay mode) while training looked back to 1 July, so on long dry spells the live value is a lower bound. It has not been tested on any other place or season.
- **"Did we get yesterday right?" checks weather numbers, not fires.** "What happened" is Open-Meteo's best estimate, not a weather station (we found no public station data for these villages). Most past days are rebuilt from the forecast issued a day earlier, not from what the 05:00 alert actually said. The first record was poor for gusts (3–17 of 30 days right depending on the community), and it is shown as it is.
- **Gusts are still underestimated.** Even the highest of several weather models forecasts gusts weaker than the best estimate in most communities (mean error −2 to −16 km/h, docs/VALIDATION.md). The range and the precautionary rule help in some places and not in others. The only real station is the Cusco airport, which is not in the valley.
- **"A similar day" is historical context only.** It is the nearest past day in five weather variables; the number of satellite detections that day does not predict today's fires.
- **"What the community sees" is unverified.** It counts anonymous yes/no answers from Willaq in Telegram; it does not change the model or the indicator, and nobody checks the answers.
- **The physics explainer is illustrative.** The numbers are today's real data, but the drawing is not to scale, the dry-grass moisture is an estimate and McArthur's slope rule is a rule of thumb.
- **Simple mode has not been tested with community members.** Its words, icons and size are our best guess.
- **Voice calls and SMS run on a Twilio trial account.** They only reach phone numbers the team has verified in Twilio; every call starts with Twilio's English trial notice; the caller ID is a US number, which a rural phone may not recognise or may not answer. Until a native speaker records `alert_high`/`alert_low`, the call speaks Spanish with a synthetic voice (Amazon Polly "Lupe"), not Quechua. "Press 1 if you heard it" proves the phone was answered and a key pressed, not that the message was understood or passed on. The daily call is placed right after the 05:00 Telegram alert.
- **Live satellite detections are only as good as FIRMS NRT.** The map shows VIIRS near-real-time detections from the last 48 h (Suomi NPP stopped delivering NRT data on 2 November 2026, so only NOAA-20 and NOAA-21 pass). A detection is not a confirmed fire, small or cloud-covered burns are missed, and results are cached for up to 3 hours.
- **The tapped-point view is an estimate for about 1 km², not your exact field.** Weather is gridded (several km); slope comes from a 90 m surface model that includes vegetation and buildings and uses McArthur's rule of thumb, which CSIRO notes is not fully validated; dry-grass moisture is a Fosberg equilibrium estimate, not a measurement. The v0.3 probability is not shown there because it was trained only on the five community points.
- **It is not a fire probability** and it never says it guarantees anything. The most it shows is the "lowest-spread hours", as information, not authorization, and always after the hours to avoid any fire use, with: *Experimental indicator. Does not guarantee safety. Follow local rules and authorities.*
- **It uses a small set of variables** (wind, humidity, days since rain). It does not use terrain, fuel type or moisture, burn size, or local knowledge. Missing variables are listed in the app.
- **Weather is a forecast for approximate points** (district capitals), not for the field where someone is burning.
- **It does not replace** SENAMHI warnings, INDECI, municipal authorities or firefighters.

## Satellite data

- **The season replay is historical; the live layer covers only 48 h.** The replay is 671 real NASA FIRMS VIIRS detections for 1 September–12 December 2026 (first on 3 Sep, last on 12 Dec), loaded from a file in the repo. Older-satellite (Suomi NPP) data was only available through 2 November. The replay was last refreshed on 12 Dec 2026; `scripts/fetch_firms.mjs` and `.github/workflows/firms.yml` can refresh it with a NASA FIRMS MAP_KEY (not configured in this repo).
- **A hotspot is not a confirmed fire.** Satellites can miss small or short burns and can be blocked by cloud or smoke. NASA advises against tactical, local-scale use of these data.
- **The cross-check is a demonstration.** Matching a declaration to a hotspot gives a *confidence level for the information*, never blame on a person or community. It has not been tested in the field.

## Community data and people

- **Declarations, logs, Willaq events and people are demo data**, stored only in this browser (localStorage), with no shared register and no user accounts. The only server-side data belongs to the Telegram channel (see [PRIVACY.md](PRIVACY.md)).
- **The Willaq is a real Telegram channel, tested by the team and 4 volunteers on 13 Dec (docs/FIELD_TEST.md).** REAL now: the 05:00 Telegram alert, the ✅ confirmation and 📢 relayed buttons, the reminder at 2 h and escalation at 4 h, the public anonymous log, and SMS and voice calls through a Twilio trial account. Still DEMO: the Willaq panel with fictional people.
- **The 05:00 alert depends on free schedulers.** On the Vercel Hobby plan the daily job runs once a day and may fire any time within that hour; the 30-minute escalation check runs on GitHub Actions, which can be delayed. In the web app itself the cycle runs when the app is opened.
- **Channel labels.** Telegram = REAL. Voice/SMS = REAL on a Twilio trial account (verified numbers only, trial notice at the start of each call). The in-app phone simulator = DEMO: it sends nothing. Offline mode = the last saved alert, not new weather.
- **Willaq confirmations are recorded live only on Telegram, and only for our own test chats; they never verify that a warning reached every household.** Telegram alerts and ✅ confirmations are real and counted in the public log; voice calls and SMS run on a Twilio trial (verified numbers only). We did not test delivery with community phones, radios or networks, and offline mode only works after one visit with internet: it shows the last saved alert for a community, not new weather. We cannot show that a warning reached anyone in a community.
- **No community user research yet.** We did not interview farmers or community leaders, and we have not tested the wording or the A5 card with them.

## Language

- **Quechua recordings by a native speaker (initials only, consent recorded) for 21 phrases: the greeting, the 5 community names (Calca, Pisac, Urubamba, Ollantaytambo, Chinchero), the days (today, tomorrow), the hours 06–17 and "to". Still provisional Spanish: `alert_high`, `avoid_all`, `precautions`, `not_permit` and `press_one` (so the real phone call is still spoken in Spanish).** Each fragment without a recording is labelled "Provisional Spanish audio (Quechua recording in progress)". Recordings from an earlier phrase list that no longer match the current text (e.g. "lower-risk hours", "postpone the burn") were not published.
- **The project name** ("nina" for fire, "willay" for to tell or warn) is still to be confirmed by a native speaker.
- **The interface, radio script, SMS and A5 card are in English and Spanish.** The Spanish text was written with AI help and has not been reviewed with community leaders yet.

## Simulations and extras

- **The fire-spread simulation** is illustrative only, with made-up parameters (50 m cells, 10 steps, 200 runs). It does not predict any real fire.
- **Protected-area proximity** covers only the Machupicchu Historic Sanctuary. It uses the official SERNANP boundary, simplified for the web (about 20 m). The "near protected area" note (within 5 km) is a prompt to check with the park authority, not a legal determination.
- **The Bayesian view** uses editable, illustrative assumptions. They are not calibrated values.
- **Community-as-sensor questions** adjust the indicator by simple rules, with no validation. Only the reported days without rain change the numbers; smoke direction and crackling grass are recorded as context.

## Legal and operational

- **Burning agrarian waste is prohibited in Peru** (DS 011-2026-MIDAGRI, Art. 28, which replaced DS 016-2012-AG; see `docs/SOURCES.md` [S19]), and Cusco has a regional ordinance against burning pasture and forests. Nina Willay does not give legal permission to burn and is not a permit system.
- **Authorities have not been consulted or involved.** Any real use would need agreement with local authorities and communities.
- **No sustainability or funding is in place.** Ideas in the README are hypotheses.
- **Open-Meteo's free tier is for non-commercial use.** A production version would need a paid plan or another data source.

## Privacy

- **No real names of people who declare burns and no phone numbers** are shown or stored.
- **"Use my location" is optional** and never asked on load. The position is rounded to ~1 km, sent only to Open-Meteo for the weather, and never saved; the log only says inside or outside the pilot area.
- **SMS or calls would need prior consent**, and reports can be corrected or removed. More in `docs/PRIVACY.md`.
