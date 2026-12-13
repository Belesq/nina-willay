# Privacy note

Nina Willay is a hackathon prototype. This note says what the app does with data today, and the rules we would keep in any real version.

## What the app stores today

- **The web app keeps its data in your browser.** The web app has no accounts and no database of its own. Burn declarations, the audit log and Willaq events are stored in your own browser (localStorage) and are labelled as demo. The browser also keeps the last weather response for each of the five prototype locations (for offline mode), the chosen language, and the date and time of the last automatic daily cycle.
- **No accounts, no names, no phone numbers.** Declarations carry no real person's name, and the interface shows no phone numbers. Demo contacts are labelled **DEMO PEOPLE**.
- **Location is approximate.** The five prototype locations (Calca, Pisac, Urubamba, Ollantaytambo, Chinchero; approximate district coordinates) use approximate district-capital coordinates. Declared burns are demo points placed by clicking the map; they carry no name or contact. Nothing is meant to identify a household or field.
- **"Use my location" is optional.** It is never requested when the app opens. The app first explains what is sent, then the browser asks for permission. The position is rounded to 2 decimals (about 1 km) before use, kept only in memory while the page is open, and never saved, not even in the offline copy. The audit log only records "location used: inside pilot area" or "outside pilot area". If permission is refused, the app simply keeps the pilot communities.
- **You can clear it.** Clearing site data in the browser removes everything the app saved. The audit log also has a **Clear log** button, and the Willaq panel has **Reset demo**.

## The Telegram bot (the only data stored on a server)

The Willaq channel is a real Telegram bot. Its data is stored in an **Upstash Redis** database in region **iad1 (Washington, D.C., USA)**, used only by our Vercel functions. Data from Peru is therefore stored in the United States.

- **What is stored, exactly:** the Telegram chat number; the community you chose; your Telegram language (Spanish or English, to answer in it); whether you are a Willaq or a backup Willaq for a community; and for each daily alert, the community, the day and the times it was sent, reminded, confirmed (✅), relayed (📢) or escalated. Nothing else: no name, no username, no phone number, no location, no message text.
- **Anonymous notices (/aviso):** only the community, the day and a 3-hour time block, stored **without any identifier** (no chat number, name or location). Each chat can send at most **3 notices per day**; to enforce this, a per-chat daily counter is kept on the server (it holds the chat number, is never shown or returned by any endpoint, expires after 30 days and is deleted by /stop). The map shows notices as "unverified community notice (Telegram)".
- **30 days:** every stored item expires 30 days after it was last written. A short rate-limit counter (20 messages per minute per chat) expires after 2 minutes.
- **/stop deletes everything** linked to your chat immediately: your chat record, your community, your Willaq role, your alerts and your notice counters.
- **What /stop cannot delete:** anonymous notices you already sent with /aviso. They contain no identifier, so they cannot be traced back to your chat, and they expire after 30 days.
- **Counters are anonymous.** The daily counts per community (for example "Calca: 3 alerts sent, 2 confirmed", median minutes to confirm, number of notices) contain no chat numbers or names. They stay after /stop and expire after 30 days.
- **What is public:** `/api/log` and the "LIVE · Telegram" block in the app show only those anonymous counts per community and day, the median time to confirm and the anonymous notices. Chat numbers are never returned.
- **Consent text shown on /start** (Spanish; English for English Telegram users):

  > Qué guardamos: el número de este chat de Telegram, la comunidad que elija y las horas en que se envían y confirman los avisos. Nada más: ni su nombre, ni su teléfono, ni su ubicación. Todo se borra solo a los 30 días sin uso, y /stop lo borra todo al instante. Si elige una comunidad, acepta recibir el aviso diario a las 05:00.

- **Phone numbers (voice call and SMS, only with consent).** A phone number is stored only if its owner shares it with the 📞 button after /llamada (Telegram only accepts the sender's own number), or if a team member registers their own, consented number with `scripts/add_voice_number.mjs`. It is stored **only on the server** (Redis), with the chosen community and the consent time, **expires after 30 days**, and **/stop deletes it immediately**. It is never shown in the app, never returned by `/api/log`, never logged, and never sent anywhere except to Twilio to place the call or SMS. The delivery record used for "press 1 if you heard it" holds no number. Calls and SMS go through **Twilio** (United States), which processes the number to connect the call under its own privacy policy.
- **Local signs (Willaq buttons) and stored forecasts.** Answers to "¿Cruje el pasto? / ¿Viento fuerte ahora? / ¿Se ve humo?" are stored only as counts per community and day (no chat number). To stop double answers, a per-chat flag is kept for 2 days and /stop deletes it. The daily cron also stores each community's 05:00 forecast numbers (gust, minimum humidity, avoid hours) for 30 days; they contain no personal data.
- **What /api/log shows per channel:** counts only (Telegram / voz / sms: sent, ✅, failed). No numbers, chat ids or delivery ids.
- **Telegram itself** sees your messages to the bot, as with any Telegram chat. We do not control Telegram's own data handling.
- **Secrets** (bot token, webhook secret, cron secret, database keys) live only in Vercel environment variables and a local, git-ignored `.env.local`; they are not in the repository.

## What leaves your browser

- **Weather requests go to Open-Meteo** with the coordinates of the selected demo community or, only if you chose "Use my location", your position rounded to about 1 km. As with any web request, Open-Meteo can see the visitor's IP address. Open-Meteo states that its API has no tracking or cookies.
- **Fire hotspots** come from a file in our repository (a historical replay of NASA FIRMS data), not from a live request.
- **Hosting:** the site is served by Vercel, which may keep standard request logs. We added no analytics or tracking scripts.
- **SMS and voice calls are real, on a Twilio trial account.** They go only to numbers registered with consent (Telegram /llamada or a CLI script) and verified in Twilio. The web app's phone simulator sends nothing; it is a preview. No secrets are in the repository.

## Rules we keep

1. **No real names** of people who declare burns.
2. **No phone numbers** in the interface.
3. **Consent first.** Any real SMS or voice contact needs the person's consent, and they can withdraw it.
4. **Reports can be corrected.** A declaration or report can be edited or withdrawn by whoever made it.
5. **Information confidence, not blame.** A hotspot or report is information with a confidence level. It is never used to accuse a person or a community.
6. **Community audio:** none is in the app yet (the team is still arranging recordings). If added, it will be included only with the speaker's informed consent, and can be removed on request.
7. **Collective land.** Communal territories belong to their communities. Any real deployment should be agreed with community authorities, not imposed.

## A legal risk we want to be upfront about

Burning agrarian waste is prohibited in Peru (see `docs/SOURCES.md` [S19, S20]). A system that records community burn notices could expose the people who declare them. For that reason a real version would need:

- minimal, coarse data and short retention,
- a clear agreement with local authorities about how declarations may and may not be used, and
- no automatic sharing of declarations with enforcement.

We have not done any of this. It is future work, not a feature.

## Children and sensitive data

The app is not designed to collect data about children or any sensitive personal information, and we do not ask for any.

## Questions or removal requests

Contact the team through GitHub Issues: https://github.com/Belesq/nina-willay/issues
