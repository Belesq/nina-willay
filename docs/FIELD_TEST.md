# Field test with volunteers (Telegram Willaq channel)

**Status: done on 13 Dec 2026. Informal first test with N people, not a validation.** N = number of volunteers, set by the team (same value as `FIELD_N` in `src/lib/fieldTest.js`).

## What we test

Whether a volunteer acting as Willaq receives the 05:00 alert on Telegram, understands it (hours to avoid any fire use first; lowest-spread hours only as information), confirms it with ✅ and relays it with 📢.

## Protocol

1. Volunteers join @NinaWillayBot with `/start`, read the consent text and choose a community. They can leave at any time with `/stop`, which deletes their data (see `docs/PRIVACY.md`).
2. One volunteer per community registers as Willaq with `/willaq`.
3. The daily alert is sent (Vercel cron at about 05:00, or triggered manually and noted as such).
4. Volunteers tap ✅ when they receive it and 📢 after passing it on.
5. We read the public anonymous log (`/api/log`): alerts sent, received, relayed, escalated, median minutes to ✅.
6. Short anonymous feedback: was the message clear? Did anything sound like permission to burn?

We do not record names, phone numbers or locations.

## Results (real numbers from the public log, /api/log, read 13 Dec 2026 16:19 UTC)

| Item | Value |
|---|---|
| Date of the alerts | 13 Dec 2026 |
| Sent automatically or manually | **Manually** (`/api/daily` with `force=1`) for the test, not by the 05:00 cron |
| Participants | N volunteers + 1 community member (brief meeting, verbal) |
| Alerts sent / received (✅) / relayed (📢) / escalated | 7 / 1 / 0 / 0 (Calca 3, Urubamba 2, Ollantaytambo 2 sent) |
| Median minutes to ✅ | 2 (one confirmation, Ollantaytambo) |
| Voice / SMS in this test | 0 / 0 (Telegram only) |

## What people told us (paraphrased, no names)

- **(a)** The main idea was understood: avoid fire at the critical hours.
- **(b)** The message was too long and repetitive. Drop technical words about satellites and indices; say directly the hour of strong wind and concrete actions for *chacras* and pastures.
- **(c)** Link the risk to signs people already feel: the wind at midday, dry grass.
- **(d)** Trust comes from local examples; validation by the community president and the *tenientes gobernadores*; clear Quechua by the Willaq on the community loudspeakers; radio at listening hours and assemblies; and seeing that following it prevents losses of livestock, crops and pasture.
- **(e)** Community member: it works; asked for a training session on how to use it, and for WhatsApp.

## What we changed the same day

- Shortened, plain messages on Telegram, /calca, SMS and voice: hours to avoid, why (afternoon wind, dry grass, the wind you feel at midday), what to do, ✅, not a permit.
- Technical details (probability, AUC, indices, sources, similar day, station) moved behind a 📊 Detalles button and /detalles: still available, not deleted.
- Quechua audio: recordings by a native speaker being imported (see README for how many phrases are recorded).

## Not done yet

Training session, WhatsApp channel, validation with community authorities. This was an informal first test with N people, not a validation.
