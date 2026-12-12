# GitHub synchronization — applies to every NINAWILLAY chat

The user requires all chats in this project to read and publish work in GitHub.
Canonical repository: https://github.com/Belesq/nina-willay
Integration branch: `main`. Existing team branches: `engine`, `ui`, `data`, `docs`.

1. At the start of every project work turn, read the latest `AGENTS.md` from GitHub `main`, then read the current target branch and the files needed for the task. Re-read relevant remote files before each new editing block. Never claim the repository was checked without a successful live read.
2. Publish each coherent, verified block of changes during active work, and publish remaining completed changes before the final reply. The user's request authorizes routine commits and pushes for the assigned task; do not ask again for each push. Respect the repository's submission cutoff: no commits after December 13, 2026, 13:00 America/Lima; fork for later work.
3. Use the GitHub integration when available. For text edits, fetch the current file SHA and use SHA-checked updates. For multiple related files, prefer a single tree/commit and an expected-head ref update. After a concurrent-update rejection, read the new remote contents and reconcile; never overwrite blindly. If the integration rejects writes with 403, use Git with the clone's existing credential manager. A failed gh login does not establish that Git credentials are unusable. Never print or copy tokens into files or chat.
4. For execution and tests, the existing clone is `C:\dev\nina-willay`. Verify its origin and current state first. The OneDrive project folder is an incomplete local workspace with an unborn Git history; do not treat its application files as the current remote source or publish the whole folder. Preserve any local work and port only reviewed task-specific changes onto a current checkout.
5. When using Git, fetch origin before work and before publishing. Fast-forward only when the worktree is clean; preserve local changes and resolve divergence explicitly. Stage only owned files. Never force-push, reset away another chat's changes, or commit unrelated work.
6. Concurrent chats must use separate branches/worktrees; never switch the branch in a checkout another chat is using. New task branches use `codex/<task>`; established role branches remain valid. Create worktrees under `C:\Users\phoen\.codex\worktrees\<task>\nina-willay` and attach them to the chat using the supported app tool. Make draft PRs for integration into main unless the user has authorized a different workflow. Publishing a branch does not merge it into main.
7. Verify each write by reading back the resulting remote content or commit. Report the branch and commit/PR link. If tests could not run, say so. If authentication, network, permissions or conflicts block synchronization, report the exact blocker and retain the work; do not claim it is synchronized.
8. This workflow synchronizes at active work boundaries. Inactive chats do not run, and there is no background, per-keystroke synchronization or automatic transcript upload. Do not create a watcher that commits other chats' unfinished edits.
9. TEAMART remains dormant unless the user's current message begins with `@teamart` or explicitly invokes `$teamart`. Only then load the project skill; synchronization does not activate it.

---

# NINA WILLAY — FULL PROJECT CONTEXT (read this before doing anything)

> Paste this whole file into any AI assistant (Codex, Claude, ChatGPT, Gemini) before asking for help.
> Keep it in the repo root as `AGENTS.md` so Codex reads it automatically.
> The team speaks Spanish: answer the humans in Spanish, but write code, UI text, README and docs in English.

---

## 1. The hackathon (hard constraints)

- **Event:** Blind Spot Hackathon 2026, run by Non-Trivial alumni. Online, 24 hours. Teams of 1–4 (we are 4). Ages 14–20, pre-university.
- **Timeline (Lima time = US Eastern time in December):**
  - Coding started **Sat Dec 12, 13:00**.
  - **Submission closes Sun Dec 13, 13:00, no exceptions.** Our internal deadline: **submit before 12:00**.
  - **No commits to the main repo after 13:00 Sunday.** To continue later, fork.
- **Kickoff phrase:** **"After the headlines — build for a problem that left the news but never really got solved."** Prevention is allowed if we justify that it will happen again.
- **Rules:**
  - Public GitHub repo with full commit history (judges check history). Only new work is scored; hiding old code disqualifies.
  - AI tools are allowed (Codex, Claude Code, etc.); we just declare them.
  - **No hardware** (judges can't test it).
  - Use public datasets/APIs/government data and **cite them**. Non-English sources need an English translation.
  - Judges may personally test the deployed app (until end of December). A public URL helps a lot.
- **Submission (Google form):** public repo link, demo video link (unlisted YouTube is fine), 2-sentence connection to the phrase, ~2,000-char description, sources, AI tools used, optional StarChart feedback.
- **Video:** **max 2:00 (they stop watching at exactly 2:00)**, in **English**, narrated (faces not required, subtitles OK). Must show the app working, one full workflow, and say who else works on the problem. Message over flashy edits.
- **Judging:**
  - Gate question: *"Has this team made a defensible case that the problem matters? If their tool worked perfectly and were widely adopted, would the world be meaningfully better?"*
  - Then: **Importance** (weighs most, together with connection to the phrase), **Neglectedness** (who else works on it — show what you searched and found), **Build** (does it work? rough-but-working beats polished-but-fake; only what's built in 24h is judged), **Honesty** (claims must match evidence; say what it can't do yet).
  - Tiebreak: *"Would this exist if you hadn't built it?"* Originality and execution weigh equally.
- **Side prize:** StarChart AI ($100) for the most insightful product feedback. Separate track, no Non-Trivial admission.

---

## 2. The project: Nina Willay

*"Nina" = fire, "willay" = to tell/warn in Quechua (to be confirmed by a native speaker).*

### One-liner
**Community fire-prevention early-warning system that turns weather, satellite and community information into localized, explainable and accessible alerts for rural Andean communities — and verifies that they were delivered.**

### Pitch line
*"We don't fight the tradition. We make it safer, coordinated and verifiable."*

### The problem
- In Peru, agricultural burning is a traditional, essential farming tool (clearing fields, renewing pastures). According to SERFOR (Peru's forest service), ~98% of forest fires come from agricultural burns that get out of control (sources in `docs/SOURCES.md`).
- Fires make headlines every dry season (2024 was a record; 2025 and 2026 again, including deaths in Calca/Cusco), then the rains come and the topic disappears. The cause is never solved.
- Bans and "don't burn" campaigns have not worked; research (IGP/UNSAAC in Cusco; UEA study with Quechua farmers) recommends community-based fire management and controlled-burn policies that consider timing.

### "After the headlines" connection
Every dry season Peru's wildfires make headlines; then the rains come, the cameras leave, and nothing changes until next year. Prevention has to happen in exactly those quiet months after the headlines.

### The gap (neglectedness hypothesis — must be presented as a researched hypothesis, not absolute truth)
- **Fires are crowded; the burn decision isn't.** Detection and firefighting have many actors (NASA FIRMS, SERFOR satellite monitoring, INDECI, SENAMHI). These are our **data sources, not competitors**.
- We did not find a Peruvian system that helps communities coordinate burns *before* ignition. Burning agrarian waste is prohibited (DS 011-2026-MIDAGRI, Art. 28, which repealed DS 016-2012-AG in Oct 2026; see `docs/SOURCES.md` [S19]), so it happens without notice, timing or records.
- Chile has burn notification (CONAF) but it requires registered land titles, offices and passwords — excluding Andean communal-land communities.
- IGP notes satellites miss small burns and recommends combining satellite data with local reports.
- SENAMHI had to redesign warnings with symbols and simple language for rural Tambos → comprehension is a real barrier.

### Pilot area
Sacred Valley / Calca area, Cusco. 5 demo communities (approximate district-capital coordinates, labeled as approximate): Calca, Pisac, Urubamba, Ollantaytambo, Chinchero.

---

## 3. Product spec (priorities)

**P0 = must work. P1 = differentiators. P2 = ambitious extras. Always finish P0 first.**

| # | Feature | Priority |
|---|---|---|
| 1 | Hourly weather from Open-Meteo (no key), with source + timestamp | P0 |
| 2 | Experimental hourly risk indicator with reasons + missing-data list | P0 |
| 3 | "Lower relative risk" hours, or "Postpone burning today" | P0 |
| 4 | "Run today's cycle now" button showing the pipeline live | P0 |
| 5 | Explanation card (status, variables, why, source/time, uncertainty, preventive advice) | P0 |
| 6 | Community radio script (ES/EN, ~30s) + SMS text | P0 |
| 7 | Audit log (localStorage, labeled demo) | P0 |
| 8 | Public deploy (Vercel) | P0 |
| 9 | Declare a burn on the map (community burn register) | P1 |
| 10 | NASA FIRMS hotspots (real historical replay) cross-checked vs declarations | P1 |
| 11 | Information confidence levels (not blame) | P1 |
| 12 | Bayesian reasoning view with user-editable assumptions | P1 |
| 13 | Willaq messenger: assign, confirm, escalate to backup | P1 |
| 14 | Phone simulator: SMS + voice call playing audio fragments with QU/ES/EN transcript | P1 |
| 15 | Printable A5 card (24h clock, wind arrow, humidity drop, 3-step checklist) as SVG | P1 |
| 16 | Visible "agents" pipeline (rule-based): Forecaster, Verifier, Critic, Communicator | P1 |
| 17 | Community-as-sensor: 3 questions that adjust the indicator | P2 |
| 18 | Protected areas layer (SERNANP) with proximity warning | P2 |
| 19 | Cellular-automaton fire-spread simulation (illustrative) | P2 |
| 20 | Real Quechua audio recorded by a native speaker | P2 |
| 21 | Real Twilio SMS/call to our own phone (video only) | P2 |
| 22 | "What Nina Willay cannot do yet" page + privacy note + REAL/DEMO badges | P0 |

---

## 4. Architecture (decided — do not change without the team)

- **Static web app, no backend.** Vite + React (JavaScript) + react-leaflet. Deployed on Vercel from GitHub.
- Open-Meteo is called directly from the browser. FIRMS data lives as a JSON file in the repo (historical replay). Logs/declarations/Willaq events stored in **localStorage**, clearly labeled as demo.
- **No LLM required** for the core: rules + templates (never breaks, no quota). Optional LLM use only as an extra.
- Twilio is NOT in the web app; only a local script for recording the video. Secrets only in `.env` (gitignored).

### File contracts (so people can work in parallel)
```
src/
  engine/            (Person 1)
    weather.js       fetchHourly(lat, lon) -> { source, fetchedAt, hours:[{time,temp,rh,wind,gust,precip}] }
    risk.js          daysSinceRain(hours), hourlyRisk(hour, dryDays), lowerRiskWindows(hoursToday, dryDays), dailySummary(...)
    messages.js      buildCard(summary), buildRadioScript(summary, lang), buildSMS(summary), quechuaFragments(summary)
    bayes.js         posterior(prior, pEgivenH1, pEgivenH0) + explainSteps(...)
    confidence.js    levels: satellite_unverified | community_report_received | corroborated_by_second_source | confirmed_by_authority
    verify.js        crossCheck(hotspots, declarations) -> per-hotspot confidence + priority + reasons
    agents.js        runCycle(community) -> steps[] from Forecaster, Verifier, Critic, Communicator (rule-based)
    sensor.js        (P2) adjust indicator from community observations, with explanation
    spread.js        (P2) cellular automaton, many runs -> probability grid (illustrative)
    mock.js          same function names with fake data (used by UI until engine is merged)
  data/              (Person 3)
    communities.js
    firms_replay.json
    demo_declarations.json   (clearly labeled DEMO)
    protected_areas.geojson  (P2)
  components/        (Person 2)
public/audio/        fragment .mp3 files (TEMP placeholders until native recordings)
docs/                (Person 4)
  NEGLECT.md, SOURCES.md, CANNOT_DO_YET.md, PRIVACY.md, SUSTAINABILITY.md, VIDEO_SCRIPT.md
```

### Risk indicator (EXPERIMENTAL heuristic — weights are unvalidated assumptions)
```
score = 0.45 * min(100, wind_kmh / 30 * 100)
      + 0.35 * (100 - relative_humidity)
      + 0.20 * min(100, dry_days / 15 * 100)
```
- Levels: Low / Moderate / High / Very high.
- Lower-relative-risk window: between 06:00–17:00 local, contiguous blocks ≥2h with score < 45 AND wind < 15 km/h. If none → "Postpone burning today".
- Always show which variables are missing and how each component contributed.

### Bayesian view (illustrative, user-editable, NOT calibrated)
`P(H1|E) = P(E|H1)·P(H1) / [P(E|H1)·P(H1) + P(E|H0)·(1−P(H1))]`, H1 = uncontrolled fire, H0 = declared controlled burn. Example defaults: prior 0.60; no declaration: P(E|H1)=0.90, P(E|H0)=0.15 → 0.90; with declaration: 0.10 vs 0.85 → 0.15. Label: *"Illustrative assumptions, not calibrated values."*

---

## 5. Non-negotiable rules (honesty, safety, privacy)

1. **Never say "safe".** Say **"lower relative risk"**. Always show: *"Experimental indicator. Does not guarantee safety. Follow local rules and authorities."*
2. Never call the indicator a "fire probability". It is an **experimental environmental risk indicator**.
3. A satellite hotspot is **not** a confirmed fire. Use confidence levels, never blame people or communities.
4. Label everything: **REAL DATA** (with source + time), **HISTORICAL REPLAY**, **DEMO PEOPLE / DEMO DATA**, **TEMP AUDIO**, **EXPERIMENTAL**, **ILLUSTRATIVE SIMULATION**.
5. Never invent data, statistics, market numbers or customers. If an API fails, show a clear error.
6. Quechua: only native-speaker recordings count as real; machine translation is not presented as reliable.
7. Privacy: no real names of people who declare burns, no phone numbers in the UI, consent required for SMS/calls, reports can be corrected.
8. Does not replace official warnings, authorities or firefighters.
9. StarChart is NOT integrated (no API/offline). We used it for explaining physics/training and give feedback separately.
10. No secrets in the repo. Small, real, frequent commits with clear messages. No fake/padding commits.

---

## 6. Team roles

| Person | Tool | Branch | Mission |
|---|---|---|---|
| P1 | Codex #1 | `engine` | All `src/engine/` modules + Vitest tests. Numbers correct and explainable. |
| P2 | Codex #2 | `ui` | Dashboard, map, card, phone simulator, Willaq, agents view, A5 export, badges, Vercel deploy. |
| P3 | Claude Code / free Codex | `data` | FIRMS key + replay JSON, communities, demo declarations, protected areas, Quechua speaker + recordings, Twilio local script, optional community audio clip (with consent). |
| P4 | Claude (chat) | `docs` | NEGLECT.md, README, sources (translated), cannot-do-yet, privacy, sustainability, Quechua phrase list, video script + recording, StarChart feedback, QA as a judge, submit the form. |

### Sync points (Lima time)
- 15:00 quick check-in · 17:00 engine on real data + UI on mock · **19:00 merge to main** · **19:30 Vercel deploy** · **20:00 HARD CUT: P0 must work on the public URL, otherwise only fix that** · 23:00 P1 review · 01:00–06:00 sleep in shifts · 09:00 feature freeze · 11:30 video uploaded · **12:00 form submitted** · 13:00 closed, no more commits.

---

## 7. README structure (final)
1. One-line pitch
2. Why it matters (with sources)
3. After the headlines
4. Who else is working on it (link NEGLECT.md)
5. Why 24 hours was enough (what works)
6. Demo (public URL + video)
7. How it works (architecture, data, indicator formula)
8. What Nina Willay cannot do yet
9. Next steps & sustainability (hypotheses: free for communities; municipalities/risk-management budgets, SERFOR/INDECI, ag insurers, PES programs, protected areas; pilot with a Cusco municipality; extend to frost/heladas warnings)
10. Sources (English translations)
11. AI tools used

---

## 8. How to help (instructions for any AI reading this)
- Respect the architecture, file contracts and rules above. Ask before changing them.
- Prefer simple, working, tested code over clever code. P0 before P1 before P2.
- Every number shown in the UI must come from an API, a cited source, or a labeled assumption.
- When unsure whether something is real or demo, label it as demo.
- Keep UI text in English (Spanish secondary labels are fine).
