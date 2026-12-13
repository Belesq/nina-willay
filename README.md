# Nina Willay

**Live demo:** https://nina-willay-five.vercel.app · **System status:** https://nina-willay-five.vercel.app/estado · **Repo:** https://github.com/Belesq/nina-willay · **Video:** https://youtu.be/2Z9VDjvH3k4

Built for the Blind Spot Hackathon 2026 (24 hours, team of four).

**Resilience.** It uses open public sources; if one does not answer, the alert still goes out with the last saved data (Redis 48 h on the server, this device in the browser) and says the time: "Datos guardados de HH:MM (la fuente pública no responde ahora)".

> **Name note.** Not related to ninawillay.earth (a historical fire-hotspot tracker made for NASA Space Apps 2026 in Moquegua). Same Quechua phrase by coincidence ('fire warning'); built from scratch during the Blind Spot Hackathon — see commit history from 12 Dec 2026, 13:00 Lima.
>
> *ES:* No tiene relación con ninawillay.earth (un registro histórico de puntos de calor hecho para NASA Space Apps 2026 en Moquegua). Mismo nombre quechua por coincidencia ('aviso de fuego'); construido desde cero durante el Blind Spot Hackathon — vea el historial de commits desde el 12 dic 2026, 13:00 Lima.

**Field test (13 Dec 2026, informal, not a validation).** 4 volunteers + 1 community member (brief verbal meeting). Real log: 7 Telegram alerts sent (manually with force=1, not the 05:00 cron), 1 ✅ received (median 2 min), 0 📢 relayed, 0 escalated.
Feedback: main idea understood (avoid fire at critical hours); the message was too long and technical. Same day we shortened it to plain words, moved technical details behind a 📊 button, and prepared Quechua audio. Details: [`docs/FIELD_TEST.md`](docs/FIELD_TEST.md).

## 1. One-line pitch

Community-level fire **prevention before ignition** for rural Andean communities: it turns weather, satellite and community information into localized, explainable alerts that say first when to avoid any fire use, and it records when a Willaq confirms the warning — live via Telegram; field test with volunteers on Dec 13 (results in [`docs/FIELD_TEST.md`](docs/FIELD_TEST.md)).

*We don't ignore rural reality: we make fire-weather legible, warnings confirmable by the Willaq, and coordination possible before the first match.*

**No generative AI in how the system runs (we used AI assistants to write the code, declared in [section 11](#11-ai-tools-used)), no machine translation: readable rules, a model tested on unseen data, a native-speaker voice (recording in progress), a trusted human messenger who confirms receiving (✅) and relaying (📢) the warning — by app, Telegram, SMS or a voice call to a basic phone. It does not verify that every household was reached.**

## 2. Why it matters

- In Peru, agricultural burning is an everyday farming tool for clearing fields and renewing pastures. SERFOR told Congress that **98% of forest fires come from uncontrolled agricultural burns** [S1]. The Ministry of Environment (MINAM) words it differently: 98% are caused by **human action** [S4].
- Fires are deadly in the same region we are building for. Media reported **seven deaths from forest fires in Cusco in 2026** as of 16 Oct, including the first death of the season in Yanatile, Calca [S18]. INDECI counted **1,754 fires and 35 deaths** in 2024 up to 25 Nov [S15].
- Research documents continued fire use despite restrictions. Burning agrarian waste is prohibited (DS 011-2026-MIDAGRI, Art. 28, which replaced DS 016-2012-AG) [S19], yet researchers in Cusco find that farmers keep using fire because it is fast, cheap and has few alternatives, and that policy relies on prohibition [S5, S6]. Studies recommend community-based fire management and legal recognition of controlled burns [S7].

**Harm reduction, not permission.** Burning agrarian waste is prohibited in Peru (DS 011-2026-MIDAGRI, Art. 28) [S19], yet field research in Cusco (Luna-Celino et al., 2025 [S7]; see also IGP/UNSAAC [S5] and Alvarez et al. [S6]) documents that fire use continues because smallholders lack affordable alternatives. Nina Willay does not promote or authorize burning: it warns when NOT to use fire and, where fire is used anyway, shares the conditions that reduce the chance a burn becomes a wildfire.
- Many farmers say they lack guidance on timing and conditions that make a fire controllable [S5].

Sources are in [`docs/SOURCES.md`](docs/SOURCES.md). The IDs in brackets refer to that file.

## 3. After the headlines

Every dry season Peru's wildfires make headlines; then the rains come, the cameras leave, and nothing changes until next year. Prevention has to happen in exactly those quiet months after the headlines.

## 4. Who else is working on it

Detection, warnings and response already have many actors: SENAMHI (regional fire-weather advisories), SERFOR and NASA FIRMS (detection), IGP (research and indicators), INDECI (emergency response). We use them as **data sources, not competitors**. In our search we found no documented public tool combining hourly local prevention alerts, offline relay and a Willaq confirmation of receipt and relay (our hypothesis). Chile has a burn-notice system, but it requires registered property documents.

**Same name, different tool.** NinaWillay (ninawillay.earth, Moquegua, NASA Space Apps 2026): historical fire-hotspot tracker for Peru 2002–2026 from NASA FIRMS (post-ignition monitoring, no hourly prevention, messenger or confirmation). Same name by coincidence; complementary.

**What already exists in the communities.** Communities already warn each other — community radio, loudspeakers, assemblies, WhatsApp groups, rondas. Nina Willay does not replace them; it feeds them: the Willaq gets an hourly forecast at 05:00, confirms receiving the warning (✅) and states whether they relayed it (📢); this does not verify that it reached every household. What is missing is not a channel, it is hourly information and a record of what the Willaq received and relayed.

Full audit with search terms, what we found and what would prove us wrong: [`docs/NEGLECT.md`](docs/NEGLECT.md).

## 5. Why 24 hours was enough (what works)

Only what was built in the 24 hours is judged, so here is what the app does. ✅ means we checked it on the public URL on 12 Dec 2026; anything not listed here is not claimed.

| Feature | Works on the public URL |
|---|---|
| Four tabs: Today, Communicate, Map & verify, About | ✅ |
| Full English / Spanish interface switch (Spanish written with AI help, not yet reviewed by community leaders) | ✅ |
| Hourly weather from Open-Meteo with source and time | ✅ |
| Experimental hourly risk indicator with reasons and missing-data list | ✅ |
| Hours to avoid any fire use first; "lowest-spread hours (information, not authorization)" only as secondary information | ✅ |
| "Run today's cycle" button showing the pipeline live (Forecaster, Verifier, Critic, Communicator) | ✅ |
| The cycle runs by itself once per Cusco day when the app is opened (not a scheduled server job) | ✅ |
| Explanation card (status, variables, why, source and time, uncertainty, advice) | ✅ |
| Radio script (EN/ES) and SMS text | ✅ |
| Phone simulator (SMS and voice call with transcript): **DEMO**, Quechua recordings by a native speaker (initials only, consent recorded) for 21 phrases: the greeting, the 5 community names (Calca, Pisac, Urubamba, Ollantaytambo, Chinchero), the days (today, tomorrow), the hours 06–17 and "to". Still provisional Spanish: `alert_high`, `avoid_all`, `precautions`, `not_permit` and `press_one` (so the real phone call is still spoken in Spanish); nothing is sent. Real voice/SMS: see the Twilio row below | ✅ |
| Willaq panel in the web app (assign, confirm, escalate): **DEMO** roles; the real flow is Telegram/call/SMS | ✅ |
| **Real** Willaq channel on Telegram: 05:00 alert, ✅ confirmation and 📢 relayed buttons, reminder at 2 h and escalation at 4 h, anonymous /aviso notices (max 3 per chat per day), public anonymous log in the app — tested by the team; field test with volunteers on Dec 13 | ✅ |
| Printable A5 card (SVG download) | ✅ |
| Audit log (localStorage, labelled demo) | ✅ |
| Burn declaration on the map | ✅ |
| NASA FIRMS historical replay cross-checked against declarations, with confidence levels | ✅ |
| Bayesian view with editable assumptions | ✅ |
| Community observations that adjust the indicator | ✅ |
| Protected-area layer (Machupicchu Historic Sanctuary) with proximity warning | ✅ |
| Illustrative fire-spread simulation | ✅ |
| Optional "Use my location" (rounded to ~1 km, never stored) | ✅ |
| Installable app; offline = the last saved alert, labelled as not live | ✅ |
| "What Nina Willay cannot do yet" page, privacy note, REAL/DEMO badges | ✅ |
| Exploratory backtest against the FIRMS replay (not a validation; see below) | ✅ |
| Four published fire-weather indices beside v0.1, thresholds pre-registered before the backtest | ✅ |
| Probability of a satellite fire detection within 10 km (v0.3), pre-registered, trained 2023–2025, tested once on 2026 | ✅ |
| Live NASA FIRMS detections (last 48 h) on the map, through a server-side proxy that keeps the key secret | ✅ |
| Tap any point on the map (for example a field): weather, hours to avoid fire, indices, slope and estimated dry-grass moisture, rounded to 0.01° and never stored | ✅ |
| **Real voice call and SMS** (Twilio trial): consented numbers only (Telegram /llamada 📞 button or a CLI script), Quechua recording or short Spanish speech, "press 1 if you heard it" recorded as ✅ with a validated Twilio signature | ✅ (trial: verified numbers only) |
| Willaq confirmations (✅ received / 📢 relayed) per channel (Telegram / voice / SMS) in the public log, counts only; does not verify that every household was reached | ✅ |
| "Did we get yesterday right?": yesterday's forecast vs what happened, pre-registered rule, running record with misses included | ✅ |
| "Why" line (hour, gust, humidity in plain words) in every message: web, Telegram, radio, SMS and voice | ✅ |
| "A similar day" from the 2023–2026 seasons (historical context) and "What the community sees" (anonymous Willaq signs from Telegram) | ✅ |
| "Who uses what?" strip, **Simple mode** (/simple: big text, one action, audio button, pictograms) and an illustrative physics explainer with today's real data | ✅ |
| "Why is the afternoon dangerous?" explainer (/explica?c=calca&h=14): valley cross-section in 5 steps with today's real hourly gust, humidity and Fosberg grass moisture, hour slider, tap-to-explain, and a seeded ILLUSTRATIVE fire automaton (McArthur slope rule) comparing 06:00 vs 14:00; also in the fire-season replay. Telegram gets the same comparison as a PNG (server-side SVG → PNG with bundled DejaVu fonts) with a "▶ Ver por qué" button; SMS and voice add the why | ✅ |
| Gust range from five weather models ("ráfagas X–Y km/h" in web, Telegram, SMS and voice) and a precautionary rule (any model ≥ 39 km/h → not a lowest-spread hour); the v1 "did we get yesterday right?" rule re-run for best_match vs multi-model max, both reported [S34] | ✅ |
| One real station: Cusco airport METAR (`/api/station`, 30 min cache) compared with yesterday's airport forecast, labelled "not the valley" [S33]; anonymous Willaq "strong wind" count next to the gust forecast | ✅ |

Rough but working beats polished but fake: every screen is labelled **REAL DATA**, **HISTORICAL REPLAY**, **DEMO PEOPLE / DEMO DATA**, **TEMP AUDIO**, **EXPERIMENTAL** or **ILLUSTRATIVE SIMULATION**.

## 6. Demo

- **Public URL:** https://nina-willay-five.vercel.app
- **Video (max 2:00):** https://youtu.be/2Z9VDjvH3k4

A judge's path: pick a community, press **Run today's cycle**, read the explanation card, open the radio script and phone simulator, declare a burn on the map, and check the satellite cross-check and Bayesian view.

### How a comunero actually uses it

1. **The Willaq** (the community messenger) joins the Telegram bot, types **/willaq** and picks the community. Every morning at about 05:00 the bot sends the day's alert: first the hours to avoid any fire use, then, if fire is used anyway, the hours of lower spread and the precautions.
2. The Willaq taps **✅ Recibido**, passes the message on **by loudspeaker, community radio or word of mouth**, and taps **📢 Ya avisé a mi comunidad**. If there is no ✅ after 2 hours the bot sends a reminder; after 4 hours it tells the backup Willaq.
3. **Anyone with a phone** can type **/calca** (or /pisac, /urubamba, /ollantaytambo, /chinchero) at any time, or **/aviso** to give an anonymous notice that fire will be used (community and time block only).
4. **Households without phones** are covered by the printable A5 card on the community board, the Tambo or the radio station.
5. **Why Telegram:** it is free for us and for users, has no per-message cost and delivers instantly. **WhatsApp is the next channel**, because it is what most people use, but its business API has costs and approval steps we could not do in 24 hours.

The counts are public (anonymous) in the app's **Communicate** tab and at `/api/log`.

### Set up the Telegram channel

1. Vercel environment variables: `TELEGRAM_BOT_TOKEN`, `TELEGRAM_WEBHOOK_SECRET`, `CRON_SECRET`, `VITE_TELEGRAM_BOT_USERNAME` and the Upstash Redis integration (`KV_REST_API_URL` / `KV_REST_API_TOKEN`, or `UPSTASH_REDIS_REST_URL` / `UPSTASH_REDIS_REST_TOKEN`).
2. `vercel env pull .env.local`, then `node scripts/set_telegram_webhook.mjs` once the deploy is live (prints only `ok` or the error).
3. GitHub repository secrets for the escalation workflow: `CRON_SECRET` (same value as in Vercel) and `APP_URL` (`https://nina-willay-five.vercel.app`).

### Run it locally

Requires Node.js 22 or newer.

```bash
npm install
npm run dev          # app at http://localhost:5173
npx vitest run       # engine and data tests
npm run build        # production build in dist/
```

The web app needs no API keys. Only the scripts in `scripts/` (FIRMS download, Twilio demo) need credentials: copy `.env.example` to `.env` (gitignored) and fill in your own values. `node scripts/backtest.mjs` reproduces the exploratory check without keys. CI runs the tests and the build on every push ([`.github/workflows/ci.yml`](.github/workflows/ci.yml)). License: [MIT](LICENSE).

## 7. How it works

- **Architecture:** Vite + React + react-leaflet web app, deployed on Vercel from GitHub. Weather is fetched from Open-Meteo in the browser. FIRMS hotspots are a JSON file in the repo (historical replay). The web app keeps declarations and logs in localStorage. The Telegram channel runs as Vercel functions in `/api` (`telegram`, `daily`, `escalate`, `log`) with an Upstash Redis store; they import the same `src/engine` code, so the bot and the web show identical numbers.
- **No LLM is needed.** Rules and templates produce every message, so the core cannot fail on a quota.
- **Channels:** the web app; the Telegram bot (05:00 alert to the Willaq, /calca, /aviso, /llamada); a voice call and an SMS through Twilio (`api/call.js`, `api/sms.js`, CRON_SECRET-protected; the daily cron calls registered numbers after Telegram). The call plays the native Quechua recording when it exists (`scripts/import_audio.mjs`), otherwise short Spanish speech; pressing 1 posts to `api/voice-ack.js`, which validates `X-Twilio-Signature` and records ✅ on channel "voz". Phone numbers live only in Redis (30 days, /stop deletes them) and never leave the server except to Twilio.
- **Trust checks:** `/api/yesterday` compares the 05:00 forecast (stored by the cron, or rebuilt from the Open-Meteo Previous Runs API) with Open-Meteo's best estimate of what happened, using the rule pre-registered in `docs/VALIDATION.md` (gust ±10 km/h, minimum humidity ±10 points, avoid-hours overlap ≥ 0.5). First record: 3–17 of 30 days depending on the community; gusts are the weak point.
- **Daily cycle:** in the web app it runs by itself once per Cusco calendar day, the first time the app is opened, and the **Run today's cycle** button works at any time. The Telegram alert is computed on the server every morning: a Vercel cron calls `/api/daily` at 10:00 UTC (05:00 Lima). On the Hobby plan, Vercel runs crons once a day and may fire them any time within that hour. A GitHub Actions workflow calls `/api/escalate` every 30 minutes (scheduled runs can be delayed).
- **Data:** Open-Meteo hourly forecast (CC BY 4.0, non-commercial free tier) [S23]; NASA FIRMS VIIRS 375 m hotspots, historical replay 1 Sep–12 Dec 2026 (671 detections) [S24]. Live detections from the last 48 h also come from FIRMS through `api/firms.js` (VIIRS NRT, cached 3 h; only position, time and confidence reach the browser). The replay was last refreshed on 12 Dec 2026; `scripts/fetch_firms.mjs` and `.github/workflows/firms.yml` can refresh it with a NASA FIRMS MAP_KEY (not configured in this repo; the live layer uses a key stored only in the Vercel server environment); five prototype locations (approximate district coordinates) in the Sacred Valley / Calca area (Calca, Pisac, Urubamba, Ollantaytambo, Chinchero).
- **Risk indicator (experimental, weights are unvalidated assumptions):**

```
score = 0.45 * min(100, wind_kmh / 30 * 100)
      + 0.35 * (100 - relative_humidity)
      + 0.20 * min(100, dry_days / 15 * 100)
```

  Levels: Low, Moderate, High, Very high. A "lowest-spread hours" window (information, not authorization) is a block of at least 2 hours between 06:00 and 17:00 Cusco time (UTC−5) with score below 45 and wind below 15 km/h. Every message shows the daytime hours outside that window first, as **hours to avoid any fire use**; if no window exists, it says **Avoid any fire use today**. The idea of using dry days comes from IGP's monitoring [S14].
- **Confidence levels** for information: satellite unverified, community report received, corroborated by a second source, confirmed by authority. A hotspot is never presented as a confirmed fire.
- **Bayesian view:** illustrative, editable assumptions, *not calibrated values*.

**Exploratory check (not a validation).** We compared the indicator with the historical NASA FIRMS replay for the five prototype locations, 1 September–31 October 2026 (305 community-days). On the 46 community-days with a FIRMS hotspot within 10 km, the mean daily maximum indicator was 66.2, versus 58.3 on the 259 days without one (+7.9). All 46 hotspot days were High or Very high, but so were 222 of the 259 no-hotspot days (87.9% of all days were High or Very high). The indicator is too broad and needs calibration; a hotspot is not an escaped-fire label. Method, limitations and per-community numbers: [`docs/VALIDATION.md`](docs/VALIDATION.md).

**Pre-registered v0.2 check (1 September–12 December 2026, 515 community-days, 48 hotspot days).** Before computing anything we committed four published indices and their thresholds (Fosberg FFWI ≥ 50, Ångström ≤ 2.5, VPD ≥ 2.7 kPa, gusts ≥ Beaufort 6). Every index was on average more fire-prone on hotspot days (AUC 0.67–0.81; v0.1 0.81), but none of the borrowed thresholds fits this valley: FFWI never reached 50, Ångström was "high" on 80% of days, and v0.1 flagged all 48 hotspot days but also 66% of the others. We did not tune any threshold. Hotspots here are mostly the burns themselves, so this partly measures when people burn, not when fires escape. Full table: [`docs/VALIDATION.md`](docs/VALIDATION.md).

**Pre-registered v0.3 probability (fitted on 2023–2025, tested once on 2026).** We committed the target, five features, the model (L2 logistic regression, fixed λ) and the decision rule before downloading any data. Target: at least one VIIRS detection within 10 km of a community point that day. On the 2026 test season (515 community-days, never used for fitting) it reached AUC 0.80 (95% CI 0.73–0.85) for days with at least one VIIRS satellite detection within 10 km — mostly burning activity, not escaped fires, and a Brier skill of 0.095 (0.037–0.143) over the season average, so, as pre-registered, Today and the Telegram report show "estimated probability of a satellite fire detection within 10 km today". Detections mostly reflect burning activity, not escaped fires. Data: [`data/training.csv`](data/training.csv); scripts: `scripts/build_training_set.mjs`, `scripts/train_v03.mjs`.

Weather data by [Open-Meteo.com](https://open-meteo.com/).

## 8. What Nina Willay cannot do yet

It is an experiment. The indicator is unvalidated and is not a fire probability (a first exploratory check found it too broad: see [`docs/VALIDATION.md`](docs/VALIDATION.md)), it never says it guarantees anything, hotspots are a historical replay, people and declarations are demo data, Quechua audio is a placeholder unless a native speaker recorded it, delivery was tested on real phones by the team and 4 volunteers on 13 Dec (Telegram; see [`docs/FIELD_TEST.md`](docs/FIELD_TEST.md)), SMS and voice calls are real but on a Twilio trial account (verified numbers only), and it does not replace authorities or firefighters. Burning agrarian waste is prohibited in Peru, and this tool is not a permit system. See [`docs/CANNOT_DO_YET.md`](docs/CANNOT_DO_YET.md) and [`docs/PRIVACY.md`](docs/PRIVACY.md).

## 9. Next steps and sustainability

These are hypotheses, not commitments:

- **Pilot** with a Cusco municipality and community authorities, agreeing first how declarations may be used.
- **Native Quechua recordings** and testing wording and the printable card with community members.
- **Free for communities.** Possible funders: municipal and risk-management budgets, SERFOR and INDECI, agricultural insurers, payment-for-ecosystem-services programmes, protected areas.
- **Validate the indicator** against real outcomes, and compare it with SENAMHI's advisories.
- **Extend to frost (heladas) warnings**, where SENAMHI has already shown that plain-language formats work [S11].
- **Production data:** Open-Meteo's free tier is non-commercial, so a deployed service would need a paid plan or another source.

## 10. Sources

Full list with links, publishers, dates and English summaries: [`docs/SOURCES.md`](docs/SOURCES.md). The main ones:

- SERFOR, presentation to the Peruvian Congress, 1 Sep 2023: 98% of forest fires due to uncontrolled agricultural burns [S1]
- MINEDU teacher leaflet (2024) and MINAM via Andina [S2, S4]
- IGP + UNSAAC, *Fire use and the role of the population… in Cusco*, May 2023 [S5]; Alvarez et al., IJDRR, 2025 [S6]
- Luna-Celino et al. (UEA), *Journal of Rural Studies*, May 2025 [S7]
- IGP, *Heat spots from satellites… in Andean Cusco*, Apr 2024: satellites miss small burns [S9]
- SENAMHI Tambos warning redesign, 2025 [S11]; SENAMHI fire-conditions advisories [S12]
- INDECI via Andina, 25 Nov 2024 [S15]; news on 2024, 2025 and 2026 fires from El Búho, Andina, Infobae, La República, RPP, Correo [S16–S18]
- El Peruano, DS 011-2026-MIDAGRI, 9 Oct 2026 (repeals DS 016-2012-AG) [S19]
- Chile CONAF burn notice, via ChileAtiende and press [S21]
- Open-Meteo [S23]; NASA FIRMS [S24]

Non-English sources are Spanish; the summaries are our own English paraphrases.

## 11. AI tools used

- **Codex:** the forecasting and risk engine and its tests, the data scripts (FIRMS replay, communities, demo declarations) and the exploratory backtest.
- **Claude Code:** the interface and its integration (tabs, English/Spanish interface, offline mode, deployment).
- **Claude (chat):** research, documentation, the video script and review of the project as a judge would see it.
- **ChatGPT image generation (DALL·E):** the decorative Sacred Valley illustration on the About tab. It is labelled in the app as AI-generated and not a photo of a real place; it carries no data.
- **StarChart:** used to explain physics and for training only. It is not integrated in the app, and the team gives feedback to StarChart separately.
