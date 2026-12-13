# Self-audit of the live app (13 Dec 2026, 08:40 Lima)

We checked https://nina-willay-five.vercel.app against the original idea (AGENTS.md) and the four judging criteria. "Fixed" means fixed in the commit that adds this file or in the next items of the same batch.

## A. Against the original idea

| Idea | Live? | Evidence | Gap |
|---|---|---|---|
| Forecaster → Verifier → Critic → Communicator (rules) | Yes | Today → "Run today's cycle"; daily server cycle at 05:00 | The 05:00 server run was not shown step by step → **/estado cycle log (item 1)** |
| Willaq messenger, confirmation, escalation | Yes, real on Telegram | ✅ / 📢 buttons, 2 h reminder, 4 h escalation, public log | Only our own test chats; no community Willaq yet |
| Quechua concatenative audio | Partly | 31-key catalogue, import script, call flow | **No native recording yet**: every Quechua clip is TEMP (Spanish TTS) |
| A5 offline card | Yes | Communicate → A5 card (SVG, QR to the bot) | Not printed or tested with people |
| Satellite vs declarations + Bayes | Yes | Map & verify; Bayes view with editable assumptions | Declarations are demo data |
| Community-as-sensor | Yes | 3 questions in the web; Willaq signs in Telegram | Telegram signs are counted but do not change the model (by design) |
| Prevention first | Yes | Hours to avoid fire first, "not a permit", Simple mode, /explica | — |

## B. Against the judging criteria

- **Importance.** README §2 cites deaths, fire counts and SERFOR's 98 % agricultural-burn share. Gap: the app itself never says who is affected → **"For the judges" cards (item 3)**.
- **Neglectedness.** docs/NEGLECT.md lists what we searched. Gap: not visible in the app → item 3.
- **Build: does it work?** All P0 and most P1/P2 work on the public URL. Real channels: web, Telegram (real), voice/SMS (Twilio trial). Gap: a judge cannot see whether the server parts are alive → **/estado (item 1)**.
- **Honesty.** Pre-registered checks (v0.2: published thresholds do not fit this valley, untuned; v0.3 AUC 0.80 on 2026; gusts are the weakest variable; "¿Acertamos ayer?" shows misses). Gaps fixed below.
- **Tiebreak: would this exist without us?** Quechua voice, Willaq confirmation (✅ received, 📢 relayed; not proof that every household was reached) and hourly prevention for the Sacred Valley; nobody else we found does these → item 3.

## C. Confusing screens and jargon

- Today mixes the indicator, v0.2 indices and v0.3 probability; a first-time reader does not know which one to act on. Mitigation: the "How it works" strip (item 2) and Simple mode.
- Jargon without explanation: FFWI, Ångström, VPD, EMC, percentile, AUC, Brier, VIIRS, METAR, replay → **glossary "?" tooltips (item 4)**.
- The fire-season replay toggle and the "season weeks" chart both use the word "replay"; the badge says HISTORICAL REPLAY on both, which is correct.

## D. Inconsistent numbers (checked across app, README and docs)

| Number | Where | Status |
|---|---|---|
| FIRMS replay: 671 detections, 3 Sep–12 Dec 2026 | README, CANNOT_DO_YET, app About | Consistent (checked against src/data/firms_replay.json: 671, first 3 Sep, last 12 Dec) |
| "621 detections" | VALIDATION.md first backtest | **Fixed**: it is the 1 Sep–31 Oct part of the replay; now says so |
| v0.2: 515 community-days, 48 hotspot days, AUC 0.67 | README, VALIDATION, CANNOT_DO_YET | Consistent |
| v0.3: AUC 0.80 on 2026 | README, CANNOT_DO_YET, app (model_v03.json 0.7968) | Consistent |
| "¿Acertamos ayer?" 7/17/15/15/3 of 30 | VALIDATION, README, app | Consistent (reproduced by scripts/validate_gusts.mjs) |
| Test count | not stated in README/docs | Nothing to fix (149 tests pass at the time of writing) |
| "Hotspots are a historical replay, not live" | CANNOT_DO_YET, app About | **Fixed**: the map also has live FIRMS (48 h) since yesterday |
| "We did not test delivery with real phones" | CANNOT_DO_YET, app About | **Fixed**: Telegram delivery is real (test chats); voice/SMS on a Twilio trial |
