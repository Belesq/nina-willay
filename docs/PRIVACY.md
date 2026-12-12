# Privacy note

Nina Willay is a hackathon prototype. This note says what the app does with data today, and the rules we would keep in any real version. Items marked **[confirm]** should be checked against the deployed app before submitting.

## What the app stores today

- **Everything is local.** There is no backend and no database. Burn declarations, the audit log and Willaq events are stored in your own browser (localStorage) and are labelled as demo.
- **No accounts, no names, no phone numbers.** Declarations carry no real person's name, and the interface shows no phone numbers. Demo contacts are labelled **DEMO PEOPLE**.
- **Location is approximate.** The five pilot communities (Calca, Pisac, Urubamba, Ollantaytambo, Chinchero) use approximate district-capital coordinates. Declared burns are demo points. [confirm] Nothing is meant to identify a household or field.
- **You can clear it.** Clearing site data in the browser removes everything the app saved. [confirm] If the app has a "reset demo data" button, mention it here.

## What leaves your browser

- **Weather requests go to Open-Meteo** with the coordinates of the selected demo community. As with any web request, Open-Meteo can see the visitor's IP address. Open-Meteo states that its API has no tracking or cookies.
- **Fire hotspots** come from a file in our repository (a historical replay of NASA FIRMS data), not from a live request.
- **Hosting:** the site is served by Vercel, which may keep standard request logs. [confirm] We added no analytics or tracking scripts.
- **SMS and voice are simulated.** The web app does not send messages or place calls. [confirm] Any real Twilio message in the video was sent once, from a local script, to the team's own phone, and no secrets are in the repository.

## Rules we keep

1. **No real names** of people who declare burns.
2. **No phone numbers** in the interface.
3. **Consent first.** Any real SMS or voice contact needs the person's consent, and they can withdraw it.
4. **Reports can be corrected.** A declaration or report can be edited or withdrawn by whoever made it.
5. **Information confidence, not blame.** A hotspot or report is information with a confidence level. It is never used to accuse a person or a community.
6. **Community audio** [confirm] (if any is used) is included only with the speaker's informed consent, and can be removed on request.
7. **Collective land.** Communal territories belong to their communities. Any real deployment should be agreed with community authorities, not imposed.

## A legal risk we want to be upfront about

Burning agrarian waste is prohibited in Peru (see `docs/SOURCES.md` [S19, S20]). A system that records planned burns could expose the people who declare them. For that reason a real version would need:

- minimal, coarse data and short retention,
- a clear agreement with local authorities about how declarations may and may not be used, and
- no automatic sharing of declarations with enforcement.

We have not done any of this. It is future work, not a feature.

## Children and sensitive data

The app is not designed to collect data about children or any sensitive personal information, and we do not ask for any.

## Questions or removal requests

Contact the team through the GitHub repository. [add contact]
