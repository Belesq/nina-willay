# Submission form: ready-to-paste answers

Answers for the Blind Spot Hackathon 2026 submission form. **Submit before 12:00 Lima time on Sun 13 Dec** (the form closes at 13:00, and no commits are allowed after that).

This text only describes what works on the deployed app at the time of writing. Before you paste, open the public URL and check each claim. If a feature has been added or removed since, edit this file first.

---

## 1. Public GitHub repository

https://github.com/Belesq/nina-willay

## 2. Demo video (max 2:00, English)

*(Team: paste the unlisted YouTube link here once uploaded.)*

Public app: https://nina-willay-five.vercel.app

## 3. Connection to the phrase (2 sentences)

> "After the headlines — build for a problem that left the news but never really got solved."

Every dry season Peru's wildfires make headlines; then the rains come, the cameras leave, and nothing changes until next year. Prevention has to happen in exactly those quiet months after the headlines.

## 4. Description (1948 characters, limit ~2,000)

Nina Willay is a free web prototype that helps rural Andean communities in the Sacred Valley, Cusco, decide when, and whether, to do an agricultural burn, before anyone lights it. SERFOR reports that 98% of Peru's forest fires come from agricultural burns that get out of control, and bans have not worked.

Each day the app turns real Open-Meteo weather (wind, humidity, days without rain) into an experimental 0–100 indicator. It shows lower relative risk hours or "postpone burning today" and explains why, with the source, fetch time and uncertainty. One button runs four visible rule-based steps (Forecaster, Verifier, Critic, Communicator); there is no AI model to trust blindly.

The warning is built to reach people without internet: a 30-second community-radio script, an SMS, a simulated voice call and a printable A5 card. A local messenger (Willaq) confirms delivery, or it escalates to a backup. Communities can declare a planned burn on the map. A NASA FIRMS historical replay is cross-checked against declarations with confidence levels that never blame anyone, and a Bayesian view shows the reasoning with editable assumptions.

The app has four tabs (Today, Communicate, Map & verify, About) and a full English/Spanish switch, because the real users are Spanish-speaking community leaders. The cycle runs on the first opening of each day, the app can be installed, and offline it shows the last saved alert, labelled as not live. An optional "Use my location" rounds the position to ~1 km and never stores it.

We are honest about limits. In an exploratory backtest every hotspot day scored High or Very high, but so did 88% of all days, so the indicator is not calibrated yet. Declarations, people and logs are demo data kept in the browser; SMS and calls are simulated; Quechua audio still needs a native speaker. Nina Willay does not replace SENAMHI, INDECI, authorities or firefighters, and it does not give permission to burn.

## 5. Who else works on this (for the video and, if asked, the form)

Detection, warnings and response already have many actors: SENAMHI (fire-weather advisories), SERFOR and NASA FIRMS (detection), IGP (research and indicators) and INDECI (emergency response). We use them as data sources, not competitors. We did not find a Peruvian public tool for coordinating burns before ignition; that is a researched hypothesis, not a certainty. Chile's CONAF burn notice exists, but it requires registered property documents. Full audit: `docs/NEGLECT.md`.

## 6. Sources

Full list with links, dates and English summaries of the Spanish sources: https://github.com/Belesq/nina-willay/blob/main/docs/SOURCES.md

Main ones:

- SERFOR, presentation to the Peruvian Congress, 1 Sep 2023: 98% of forest fires come from uncontrolled agricultural burns [S1]
- IGP and UNSAAC, fire use by the population in Cusco, May 2023 [S5]; Alvarez et al., IJDRR, 2025 [S6]
- Luna-Celino et al. (UEA), *Journal of Rural Studies*, May 2025: community-based fire management [S7]
- IGP, heat spots from satellites in Andean Cusco, Apr 2024: satellites miss small burns [S9]
- SENAMHI warning redesign for Tambos, 2025 [S11]; SENAMHI fire-conditions advisories [S12]
- INDECI via Andina, 25 Nov 2024 [S15]; news coverage of the 2024–2026 fire seasons [S16–S18]
- El Peruano, DS 011-2026-MIDAGRI, Art. 28, 9 Oct 2026 [S19]
- Chile CONAF burn notice [S21]
- Data: Open-Meteo weather (CC BY 4.0) [S23]; NASA FIRMS VIIRS hotspots, historical replay 1 Sep–31 Oct 2026 [S24]; INEI district-capital coordinates; SERNANP boundary via MINAM Geoservidor

Non-English sources are in Spanish; the English summaries are our own paraphrases.

## 7. AI tools used

- **Codex:** the risk engine and its tests, the data scripts (FIRMS replay, communities, demo declarations) and the exploratory backtest.
- **Claude Code:** the interface and its integration (tabs, English/Spanish interface, offline mode, deployment).
- **Claude (chat):** research, documentation and review of the project as a judge would see it.
- **StarChart:** training only (explaining physics). It is not integrated in the app.
- **ChatGPT image generation (DALL·E):** the decorative Sacred Valley illustration on the About tab, labelled in the app as AI-generated and not a photo of a real place.

## 8. StarChart feedback (optional, separate prize)

*(Team: write this yourselves from your own experience with StarChart. Do not paste AI-generated feedback.)*

---

## What this text deliberately does not claim

These items are not in the description because they do not work on the deployed app at the time of writing. Add them only after checking them on the public URL:

- A scheduled server-side cycle (today it runs only when the app is opened)
- The "headline cycle" chart (2024 and 2025 FIRMS data need an API key)
- Real Quechua audio, real SMS or calls from the web app, field testing with communities

## Character count

The description in section 4 has **1948** characters (counted with `node`, spaces and line breaks included). To recount after editing:

```
node -e "const t=require('fs').readFileSync('docs/SUBMISSION.md','utf8');const d=t.split('## 4.')[1].split('## 5.')[0].split('\n').slice(1).join('\n').trim();console.log([...d].length)"
```
