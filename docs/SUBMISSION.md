# Submission form: ready-to-paste answers

Answers for the Blind Spot Hackathon 2026 submission form, **in the order of the form fields** (as listed in AGENTS.md: repository, video, connection to the phrase, description, sources, AI tools, StarChart feedback). Background research for the video and the judges follows after the form fields. **Submit before 12:00 Lima time on Sun 13 Dec** (the form closes at 13:00, and no commits are allowed after that).

This text only describes what works on the deployed app at the time of writing. Before you paste, open the public URL and check each claim. If a feature has been added or removed since, edit this file first. If the live form orders its fields differently, follow the form.

---

## Form fields

### 1. Public GitHub repository

https://github.com/Belesq/nina-willay

### 2. Demo video (max 2:00, English)

*(Team: paste the unlisted YouTube link here once uploaded.)*

Public app: https://nina-willay-five.vercel.app

### 3. Connection to the phrase (2 sentences)

> "After the headlines — build for a problem that left the news but never really got solved."

Every dry season Peru's wildfires make headlines; then the rains come, the cameras leave, and nothing changes until next year. Prevention has to happen in exactly those quiet months after the headlines.

### Name note (paste where useful)

Not related to ninawillay.earth (a historical fire-hotspot tracker made for NASA Space Apps 2026 in Moquegua). Same Quechua phrase by coincidence ('fire warning'); built from scratch during the Blind Spot Hackathon — see commit history from 12 Dec 2026, 13:00 Lima.

ES: No tiene relación con ninawillay.earth (un registro histórico de puntos de calor hecho para NASA Space Apps 2026 en Moquegua). Mismo nombre quechua por coincidencia ('aviso de fuego'); construido desde cero durante el Blind Spot Hackathon — vea el historial de commits desde el 12 dic 2026, 13:00 Lima.

### Field test summary

**Field test (13 Dec 2026, informal, not a validation).** 4 volunteers + 1 community member (brief verbal meeting). Real log: 7 Telegram alerts sent (manually with force=1, not the 05:00 cron), 1 ✅ received (median 2 min), 0 📢 relayed, 0 escalated.
Feedback: main idea understood (avoid fire at critical hours); the message was too long and technical. Same day we shortened it to plain words, moved technical details behind a 📊 button, and prepared Quechua audio. Details: [`docs/FIELD_TEST.md`](docs/FIELD_TEST.md).

### 4. Description (1958 characters, limit ~2,000)

Nina Willay is a free prototype for community-level fire prevention before ignition in the Sacred Valley, Cusco. SERFOR told Congress that 98% of Peru's forest fires come from uncontrolled agricultural burns.

Burning agrarian waste is prohibited (DS 011-2026-MIDAGRI, Art. 28), yet field research in Cusco (Luna-Celino et al., 2025) documents that fire use continues because smallholders lack affordable alternatives. Nina Willay does not promote or authorize burning: it warns when NOT to use fire and, where fire is used anyway, shares the conditions that reduce the chance a burn becomes a wildfire.

Each day it turns real Open-Meteo weather into an experimental 0–100 indicator, shown beside four published fire-weather indices (Fosberg, Ångström, vapour pressure deficit, gusts). Messages are short and plain: hours to avoid fire, why, what to do, "not a permit"; details sit behind a button. A "real fire season" mode replays 6 Oct 2026 in Calca. Rule-based; no generative AI in how the system runs.

Communities already warn each other by radio, loudspeakers and assemblies; Nina Willay feeds those channels. A real Telegram bot sends the local messenger (Willaq) the alert at 05:00 and records when they confirm (✅) and relay it (📢), with a reminder and a backup; calls and SMS run on a Twilio trial. A radio script and a printable A5 card cover homes without phones. FIRMS hotspots are cross-checked against community notices with confidence levels that blame no one. English/Spanish, works offline.

Limits: we pre-registered thresholds, then checked 515 community-days (Sep–Dec 2026). Every index ranked hotspot days higher (AUC 0.67–0.81), but no borrowed threshold fits this valley: our indicator flagged all 48 hotspot days and 66% of the others, and most hotspots are the burns themselves. An informal test on 13 Dec found the message too long; we shortened it that day. Not a validation. It does not replace SENAMHI, INDECI or firefighters.

### 5. Sources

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
- Published fire-weather indices: Fosberg (1978) with the NOAA SPC reference [S25]; Ångström (1949) [S26]; Clarke et al., *Nature Communications*, 2022, VPD thresholds [S27]; WMO Beaufort scale [S28]
- Data: Open-Meteo forecast and historical archive (CC BY 4.0) [S23]; NASA FIRMS VIIRS hotspots, historical replay 1 Sep–12 Dec 2026, 671 detections [S24]; INEI district-capital coordinates; SERNANP boundary via MINAM Geoservidor

Non-English sources are in Spanish; the English summaries are our own paraphrases.

### 6. AI tools used

- **Codex:** the risk engine and its tests, the data scripts (FIRMS replay, communities, demo declarations) and the first exploratory backtest.
- **Claude Code:** the interface and its integration (tabs, English/Spanish interface, offline mode, deployment), the Telegram Willaq channel (Vercel functions, Upstash Redis), the fire-season replay mode, the published indices and the pre-registered extension of the backtest.
- **Claude (chat):** research, documentation and review of the project as a judge would see it.
- **StarChart:** training only (explaining physics). It is not integrated in the app.
- **ChatGPT image generation (DALL·E):** the decorative Sacred Valley illustration on the About tab, labelled in the app as AI-generated and not a photo of a real place.

### 7. StarChart feedback (optional, separate prize)

*(Team: write this yourselves from your own experience with StarChart. Do not paste AI-generated feedback.)*

---

## Background research

For the video ("who else works on this") and for judges who ask. The full audit, with every source, is in [`docs/NEGLECT.md`](NEGLECT.md).

**Question.** For fire prevention *before ignition* in the Cusco highlands, is there a system that (a) says in plain language, by the hour, when to avoid any fire use today, (b) reaches people without internet through channels communities already use, and (c) records that the warning arrived?

**How we searched.** On 12 Dec 2026, one team member ran about a dozen rounds of web search with an AI assistant, in Spanish and English. Terms included "SENAMHI aviso condiciones favorables incendios forestales 2026", "Perú aplicativo registro aviso de quemas comunidades Cusco", "CONAF aviso de quemas requisitos" and "IGP satélites no detectan quemas pequeñas Cusco". Sites reached: gob.pe (SENAMHI, SERFOR, INDECI, IGP, Cusco Regional Government), MINAM, the IGP repository, Peruvian Congress documents, El Peruano, Peruvian and Chilean press, NASA Earthdata, the UEA research portal and app stores.

**Who else works on it.** Detection, warnings and response already have many actors, and we use them as data sources, not competitors:

- **SENAMHI:** regional, multi-day fire-conditions advisories, and a plain-language warning redesign for Tambos (built for frost, not fire).
- **SERFOR and NASA FIRMS:** satellite detection of heat spots. Both note that a heat spot is not necessarily a fire, and that small burns are missed.
- **IGP and UNSAAC:** research and vegetation indicators; IGP recommends combining satellites with local reports.
- **INDECI and the regional operations centres:** response and damage reports after fires happen.
- **Cusco Regional Government:** public calls to avoid fire use.
- **Abroad:** Chile's CONAF burn notice requires registered property documents; Spain's and the US's burn apps are built around permits and smartphones.
- **Communities themselves** already warn each other by community radio, loudspeakers, assemblies, WhatsApp groups and rondas. Nina Willay feeds those channels; it does not replace them.

**What we found.** We found no documented public tool that combines hourly, community-level prevention alerts, offline relay and a Willaq confirmation of receipt and relay. What is missing is not a channel; it is hourly information and proof that the warning arrived. This is a researched hypothesis, not a certainty. We would be wrong if a municipality, SERFOR office, the Tambo network or an NGO already sends hourly community-level fire-weather warnings in the Sacred Valley and records that they arrived.

**Why it keeps happening.** Burning agrarian waste is prohibited (DS 011-2026-MIDAGRI), but researchers describe the ban as largely unenforced, and say it leaves farmers without viable alternatives. Some of them recommend recognizing and managing traditional controlled burns. The hotspot chart in the app shows the same season pattern: detections peak in the driest weeks (late September to mid October 2026) and fall sharply once the rains return. Then the news moves on.

**Limits of this research.** One researcher, one session, web search only. We did not phone municipalities, SERFOR, SENAMHI or INDECI, and did not interview farmers; local or informal arrangements would not show up. Most sources are in Spanish and our English summaries may lose nuance.

---

## What this text deliberately does not claim

These items are not in the description because they do not work on the deployed app at the time of writing. Add them only after checking them on the public URL:

- A multi-year "headline cycle" chart: the app shows one season only (Sep–Dec 2026); 2024 and 2025 FIRMS data would need a NASA FIRMS MAP_KEY, which is not configured in this repo
- Real Quechua audio, real SMS or calls from the web app
- Field-test results: add them only after the team fills in `docs/FIELD_TEST.md`

## Character count

The description in field 4 has **1958** characters (counted with `node`, spaces and line breaks included). To recount after editing:

```
node -e "const t=require('fs').readFileSync('docs/SUBMISSION.md','utf8');const d=t.split('### 4.')[1].split('### 5.')[0].split('\n').slice(1).join('\n').trim();console.log([...d].length)"
```
