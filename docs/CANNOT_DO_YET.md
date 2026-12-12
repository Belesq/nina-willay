# What Nina Willay cannot do yet

This file mirrors the in-app "What Nina Willay cannot do yet" page. **P2: copy these items into the page so both say the same thing.** If a feature is not built or works differently on the deployed URL, edit both. Items marked **[confirm]** depend on what the team actually shipped.

## The risk indicator

- **It is experimental and unvalidated.** The weights (wind 0.45, low humidity 0.35, i.e. 100 minus relative humidity, dry days 0.20) are our assumptions. We did not calibrate them against real burn or fire outcomes.
- **It is not a fire probability** and it never says "safe". The best it says is "lower relative risk", with: *Experimental indicator. Does not guarantee safety. Follow local rules and authorities.*
- **It uses a small set of variables** (wind, humidity, days since rain). It does not use terrain, fuel type or moisture, burn size, or local knowledge. Missing variables are listed in the app.
- **Weather is a forecast for approximate points** (district capitals), not for the field where someone is burning.
- **It does not replace** SENAMHI warnings, INDECI, municipal authorities or firefighters.

## Satellite data

- **Hotspots are a historical replay, not live.** [confirm] They are real NASA FIRMS detections from a past period, loaded from a file in the repo.
- **A hotspot is not a confirmed fire.** Satellites can miss small or short burns and can be blocked by cloud or smoke. NASA advises against tactical, local-scale use of these data.
- **The cross-check is a demonstration.** Matching a declaration to a hotspot gives a *confidence level for the information*, never blame on a person or community. It has not been tested in the field.

## Community data and people

- **Declarations, logs, Willaq events and people are demo data**, stored only in this browser (localStorage). There is no server, no shared register and no real user accounts.
- **Willaq (assign, confirm, escalate) is a simulation.** No real person is contacted.
- **SMS and voice calls are simulated** in the phone simulator. [confirm] If the demo video shows a real Twilio message or call, it was a one-time test to the team's own phone, and the web app cannot send any.
- **We did not test delivery** with real phones, radios or networks, and the app needs an internet connection to load. We cannot show that a warning reached anyone in a community.
- **No community user research yet.** We did not interview farmers or community leaders, and we have not tested the wording or the A5 card with them.

## Language

- **Quechua audio is a placeholder** [confirm] (labelled TEMP AUDIO) unless it was recorded by a native speaker. Machine translation is not presented as reliable.
- **The project name** ("nina" for fire, "willay" for to tell or warn) is still to be confirmed by a native speaker.
- Radio scripts are in Spanish and English.

## Simulations and extras

- **The fire-spread simulation** [confirm] is illustrative only, with made-up parameters. It does not predict any real fire.
- **Protected-area proximity** [confirm] uses approximate boundaries and is a prompt to check with the park authority, not a legal determination.
- **The Bayesian view** uses editable, illustrative assumptions. They are not calibrated values.
- **Community-as-sensor questions** [confirm] adjust the indicator by simple rules, with no validation.

## Legal and operational

- **Burning agrarian waste is prohibited in Peru** (DS 011-2026-MIDAGRI, Art. 28, which replaced DS 016-2012-AG; see `docs/SOURCES.md` [S19]), and Cusco has a regional ordinance against burning pasture and forests. Nina Willay does not give legal permission to burn and is not a permit system.
- **Authorities have not been consulted or involved.** Any real use would need agreement with local authorities and communities.
- **No sustainability or funding is in place.** Ideas in the README are hypotheses.
- **Open-Meteo's free tier is for non-commercial use.** A production version would need a paid plan or another data source.
