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

## 4. Description (1840 characters, limit ~2,000)

Nina Willay is a free prototype for community-level fire prevention before ignition in the Sacred Valley, Cusco. SERFOR told Congress that 98% of Peru's forest fires come from uncontrolled agricultural burns.

Burning agrarian waste is prohibited in Peru (DS 011-2026-MIDAGRI, Art. 28), yet field research in Cusco (Luna-Celino et al., 2025) documents that fire use continues because smallholders lack affordable alternatives. Nina Willay does not promote or authorize burning: it warns when NOT to use fire and, where fire is used anyway, shares the conditions that reduce the chance a burn becomes a wildfire.

Each day it turns real Open-Meteo weather (wind, humidity, days without rain) into an experimental 0–100 indicator. Every message says first which hours to avoid any fire use; the lowest-spread hours come only as information, not authorization, with source, time and uncertainty. Four visible rule-based steps, no AI model.

Communities already warn each other by radio, loudspeakers and assemblies; Nina Willay feeds those channels. A real Telegram bot sends the local messenger (Willaq) the alert at 05:00 and records when they confirm and relay it, with a reminder and a backup; anonymous counts are public in the app. A radio script and a printable A5 card cover homes without phones. A historical NASA FIRMS replay is cross-checked against community notices with confidence levels that blame no one. English/Spanish, installable, works offline with the last saved alert.

Limits: in an exploratory backtest every hotspot day scored High or Very high, but so did 88% of all days, so the indicator is not calibrated. Telegram was tested by the team; a field test with volunteers runs on Dec 13. SMS and voice calls are simulated, and Quechua audio needs a native speaker. It does not replace SENAMHI, INDECI or firefighters.

## 5. Who else works on this (for the video and, if asked, the form)

Detection, warnings and response already have many actors: SENAMHI (fire-weather advisories), SERFOR and NASA FIRMS (detection), IGP (research and indicators) and INDECI (emergency response). We use them as data sources, not competitors. In our search we found no documented public tool combining hourly local prevention alerts, offline relay and delivery confirmation; that is a researched hypothesis, not a certainty. Communities already warn each other — community radio, loudspeakers, assemblies, WhatsApp groups, rondas. Nina Willay does not replace them; it feeds them: the Willaq gets a verifiable hourly forecast at 05:00 and the system records that the warning arrived. What is missing is not a channel, it is hourly information and proof of delivery. Chile's CONAF burn notice exists, but it requires registered property documents. Full audit: `docs/NEGLECT.md`.

## 6. Sources

Full list with links, dates and English summaries of the Spanish sources: https://github.com/Belesq/nina-willay/blob/main/docs/SOURCES.md

Main ones:

- SERFOR, presentation to the Peruvian Congress, 1 Sep 2023: 98% of forest fires come from uncontrolled agricultural burns [S1]. MINAM words it separately as 98% caused by human action [S4]
- IGP and UNSAAC, fire use by the population in Cusco, May 2023 [S5]; Alvarez et al., IJDRR, 2025 [S6]
- Luna-Celino et al. (UEA), *Journal of Rural Studies*, May 2025: fire use and community-based fire management with Quechua farmers [S7]
- IGP, heat spots from satellites in Andean Cusco, Apr 2024: satellites miss small burns [S9]
- SENAMHI warning redesign for Tambos, 2025 [S11]; SENAMHI fire-conditions advisories [S12]
- INDECI via Andina, 25 Nov 2024 [S15]; news coverage of the 2024–2026 fire seasons [S16–S18]
- El Peruano, DS 011-2026-MIDAGRI, Art. 28, 9 Oct 2026 [S19]
- Chile CONAF burn notice [S21]
- Data: Open-Meteo weather (CC BY 4.0) [S23]; NASA FIRMS VIIRS hotspots, historical replay 1 Sep–12 Dec 2026, 671 detections [S24]; INEI district-capital coordinates; SERNANP boundary via MINAM Geoservidor

Non-English sources are in Spanish; the English summaries are our own paraphrases.

## 7. AI tools used

- **Codex:** the risk engine and its tests, the data scripts (FIRMS replay, communities, demo declarations) and the exploratory backtest.
- **Claude Code:** the interface and its integration (tabs, English/Spanish interface, offline mode, deployment) and the Telegram Willaq channel (Vercel functions, Upstash Redis).
- **Claude (chat):** research, documentation and review of the project as a judge would see it.
- **StarChart:** training only (explaining physics). It is not integrated in the app.
- **ChatGPT image generation (DALL·E):** the decorative Sacred Valley illustration on the About tab, labelled in the app as AI-generated and not a photo of a real place.

## 8. StarChart feedback (optional, separate prize)

*(Team: write this yourselves from your own experience with StarChart. Do not paste AI-generated feedback.)*

---

## What this text deliberately does not claim

These items are not in the description because they do not work on the deployed app at the time of writing. Add them only after checking them on the public URL:

- The "headline cycle" chart (2024 and 2025 FIRMS data need an API key)
- Real Quechua audio, real SMS or calls from the web app
- Field-test results: add them only after the team fills in `docs/FIELD_TEST.md`

## Character count

The description in section 4 has **1840** characters (counted with `node`, spaces and line breaks included). To recount after editing:

```
node -e "const t=require('fs').readFileSync('docs/SUBMISSION.md','utf8');const d=t.split('## 4.')[1].split('## 5.')[0].split('\n').slice(1).join('\n').trim();console.log([...d].length)"
```
