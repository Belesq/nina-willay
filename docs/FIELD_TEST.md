# Field test with volunteers (Telegram Willaq channel)

**Status: planned for 13 Dec 2026. No results yet.** This file will be filled in by the team with what actually happened. Until then, nothing here is a result, and the app and README only claim that the channel was tested by the team.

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

## Results

*To be completed by the team. Leave empty rather than estimate.*

| Item | Value |
|---|---|
| Date and time of the alert | |
| Sent automatically or manually | |
| Volunteers (number only) | |
| Alerts sent / received (✅) / relayed (📢) / escalated | |
| Median minutes to ✅ | |
| Feedback (anonymous, short) | |
| Problems found | |
