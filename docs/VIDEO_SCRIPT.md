# Video script (English, target 1:55, hard limit 2:00)

Judges stop watching at exactly 2:00, so we aim to finish at **1:55**. Narration is about **250 words** at a steady pace (roughly 130–140 words per minute), with a few seconds of silence while the screen does the work. Faces are not required. Add subtitles in English.

**Rules for recording**
- Use the deployed URL: https://nina-willay-five.vercel.app. Show the real app working, one full workflow, with no faked screens. If Open-Meteo fails while recording, show nothing fake: try again later.
- Keep the REAL / DEMO / HISTORICAL REPLAY / provisional-audio badges visible.
- Never say "safe", and never suggest any hour is allowed. Say "hours to avoid any fire use" first, and "lowest-spread hours (information, not authorization)" only after.
- Satellite data is always the "historical NASA FIRMS replay", never live.
- Say clearly what is REAL (Telegram alert, ✅ confirmation, reminder and escalation, public anonymous log) and what is REAL on a Twilio trial (voice/SMS, verified numbers only, trial notice at the start) and what is DEMO (the in-app phone simulator, the Willaq panel with demo people).
- Put the source on screen as small text whenever a number appears.
- Do not show real names or phone numbers. If you show a real Twilio message, use a team member's own phone, and blur the number.

| Time | On screen | Narration |
|---|---|---|
| **0:00–0:07** | **Community voice (optional).** A short clip from someone in a community, with consent, with English subtitles. If you don't have one, skip it and start at 0:07 (the extra 7 seconds go to the demo). Do not write or invent a quote. | *(the clip, or silence)* |
| **0:07–0:24** | **The headline cycle.** Titles only of real headlines about the 2026 Cusco fires (use text cards, not copied photos), then a calendar graphic of dry season, then rains. Small source line: "SERFOR 2023 [S1]; Infobae/EFE 16 Oct 2026 [S18]". | "Every dry season, Peru's wildfires make headlines. This year, people died in Cusco. Then the rains come, and the topic disappears. SERFOR says ninety-eight percent of these fires come from uncontrolled agricultural burns. Research documents continued fire use despite restrictions." |
| **0:24–0:30** | App open on the **Today** tab; point at the four tabs: Today, Communicate, Map & verify, About. | "Nina Willay is community-level fire prevention before ignition. It records when a local messenger confirms the warning." |
| **0:30–0:39** | **Today:** select **Calca**. Click **Run today's cycle**; the steps appear one after another: Forecaster, Verifier, Critic, Communicator. (The line "Ran automatically today at…" may be visible: the cycle also runs on the first opening of each day.) | "Pick Calca. One click runs today's cycle: forecaster, verifier, critic, communicator." |
| **0:39–0:49** | Hourly chart with **REAL DATA** badge, source and timestamp, then the explanation card (status, variables, why, uncertainty, missing data). | "Weather is real hourly data from Open-Meteo, with source and time. Our experimental indicator shows why, and what's missing." |
| **0:49–0:55** | The card headline in red: **"Avoid any fire use today: …"**, then the line below it: "If fire is used anyway — lowest-spread hours (information, not authorization)". Show the disclaimer and the legal note. | "First, the hours to avoid any fire. Lowest-spread hours are information, never permission." |
| **0:55–1:06** | **Communicate** tab: radio script and SMS, then the **phone simulator** playing the voice call with transcript (**Provisional Spanish audio (Quechua recording in progress)** badge visible). Then press **ES** in the header: the whole interface switches to Spanish. | "It writes a radio script and an SMS, and simulates a voice call. The Quechua audio is a labeled placeholder. Everything switches to Spanish for community leaders." |
| **1:06–1:13** | **REAL:** a team phone with @NinaWillayBot showing the 05:00 alert (hours to avoid first); tap **✅ Recibido**. Cut to **Communicate → "LIVE · Telegram"** with the count updated. The bot shows no names. | "This part is real: the Willaq gets the alert on Telegram at five a.m., confirms it, and it appears in a public, anonymous log." |
| **1:13–1:22** | **Map & verify** tab: declare a burn on the map. A **HISTORICAL REPLAY** hotspot appears with its confidence level. Then open the **Bayes** view and change one assumption. | "Community notices are cross-checked against a historical NASA FIRMS replay, with confidence levels, never blame." |
| **1:22–1:30** | **About** tab: the exploratory check. Small source line: "FIRMS replay, 1 Sep–31 Oct 2026, docs/VALIDATION.md". | "We tested it: every hotspot day scored High, but so did eighty-eight percent of all days. It isn't calibrated yet." |
| **1:30–1:40** | Text cards, one per actor: SENAMHI (regional fire-weather advisories), SERFOR and NASA FIRMS (detection), IGP (research), INDECI (response). Then: "Communities already warn each other: radio, loudspeakers, assemblies, WhatsApp, rondas." Then: "No documented public tool combining hourly local prevention alerts, offline relay and a Willaq confirmation of receipt and relay. Our hypothesis. docs/NEGLECT.md". | "Agencies detect and warn. Communities already warn each other by radio and loudspeaker. We feed them what's missing: hourly information, and the Willaq confirms receiving and relaying it." |
| **1:40–1:49** | The "What Nina Willay cannot do yet" page, scrolling slowly; then 2 seconds of the offline banner ("Offline — showing the last saved alert from…"). | "Calls and SMS are real but on a trial account; volunteers tested it on December thirteenth. Offline, it shows the last saved alert. It doesn't replace authorities." |
| **1:49–1:55** | End card with the URL and the repo link. | "Next: a pilot with a Cusco municipality. Try it at nina-willay-five.vercel.app." |

## Checks before you export

1. **Length:** the final file is **1:55 or less** (check the exported file, not the editor).
2. **Words on screen match the app:** the same badge names, the same level names.
3. **Every number on screen has a source line.** The only numbers in this script are the 98% [S1], the Cusco deaths, which we say only as "people died" [S18], and the 88% from our exploratory check (docs/VALIDATION.md).
4. **If a native-speaker Quechua recording exists**, change the 0:55 line to "the Quechua audio was recorded by a native speaker", and remove the TEMP AUDIO badge only if that is true.
5. **Field test:** if `docs/FIELD_TEST.md` has results before recording, you may show them; otherwise say only that it is planned.
6. **If you cut for time**, cut the community clip first, then the Bayes mention. Do not cut the "cannot do yet" scene; honesty is judged.
7. **Questions to answer in the video** (the judges ask): the problem matters (0:07–0:24), it works (0:24–1:22), how well it works (1:22–1:30), who else works on it (1:30–1:40), what it can't do (1:40–1:49).

## If the team has the community voice clip

- Get **consent** in writing (a message is enough), and tell the speaker where it will be published.
- Keep it to 5–7 seconds, and subtitle it in English. If it is in Quechua, have a native speaker check the subtitle.
- Do not edit the speaker's words in a way that changes their meaning.
