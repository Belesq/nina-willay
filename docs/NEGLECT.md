# Who else works on this? A research audit

This is a record of what we searched and found, not a claim that nothing exists. Source IDs like [S12] point to `docs/SOURCES.md`.

## 1. Research question

> For community-level fire **prevention before ignition** in the Cusco highlands, is there any system that
> (a) tells people, in plain language and by the hour, when to avoid any fire use today,
> (b) reaches people without internet through the channels communities already use, and
> (c) records that the warning actually reached someone?

## 2. What already exists

| Actor / system | What it provides | Scale and channel | What it leaves open for the burn decision |
|---|---|---|---|
| **SENAMHI** fire-conditions advisories, weekly bulletins, quarterly outlook [S12] | Multi-day "atmospheric conditions favourable for forest fires" advisories with colour levels (for example, Advisory no. 009 for 6–10 Oct 2026 covered eight regions including Cusco). The quarterly outlook is marked "product in testing". | Regional maps, PDFs and press | Not hourly and not for a single community. Nothing on when *today* is relatively better, and no delivery check. |
| **SENAMHI Tambos warnings** [S11] | A redesigned warning format with symbols, colours and simple language, plus training for Tambo managers and boards for places without internet. | Tambo network in the southern highlands | Built for events such as frost, not for fire or burn timing. It shows that plain-language design is a real barrier, and that it can be solved. |
| **SERFOR** satellite monitoring (SAMI) and heat-spot application [S3, S13] | 24-hour monitoring of fires and heat spots; prevention campaigns; district-level work through its Cusco office. | Institutional platform | Detection and response. SERFOR itself notes that a heat spot is not necessarily a fire. No pre-ignition coordination with communities. |
| **NASA FIRMS** [S24] | Near-real-time heat spots (MODIS, VIIRS 375 m), free. | Global map and data feeds | NASA advises against using it for tactical or local-scale decisions, and small or short burns can be missed. We use it as a data source, not as proof of a fire. |
| **IGP** vegetation indicators and research [S5, S6, S9, S14] | Dry-day and vegetation hazard indicators; studies of community fire use in Cusco; evidence on the limits of satellites for small burns; recommendation of hybrid satellite plus local reporting. | Monthly bulletins, papers | Analysis and recommendations, not a tool communities use day to day. |
| **INDECI / COEN** [S15] | Emergency reports, damage counts, response coordination. | National and regional operations centres | Reports fires *after* they happen. |
| **Cusco Regional Government / COER** [S18] | Alerts and public calls to avoid fire use during high-risk periods. | Press releases, regional operations centre | Messaging to stop burning, but not hourly, community-level information or a record that the warning arrived. |
| **Chile: CONAF burn notice** [S21] | Notice of controlled burns, a burn calendar, suspension on windy days. | Offices and online with login | Requires registration of a rural property with proof of ownership or lease, an ID, a roll number and a photo. This may not fit communities that manage land collectively (see 5.4). |
| **Spain: Control Foc; US: Burn Permits** [S22] | Municipal burn authorizations, permitted dates, live map of active burns. | Mobile apps and web | Built around a permit-issuing authority and registered smartphone users. |
| **NinaWillay** (ninawillay.earth, Moquegua, NASA Space Apps 2026) | Historical fire-hotspot tracker for Peru 2002–2026 from NASA FIRMS, in Spanish, Quechua (runasimi) and English. | Website | Post-ignition monitoring: no hourly prevention, no messenger and no confirmation. Same name by coincidence; complementary. |

### What communities already do

Communities already warn each other — community radio, loudspeakers, assemblies, WhatsApp groups, rondas. Nina Willay does not replace them; it feeds them: the Willaq gets an hourly forecast at 05:00, confirms receiving the warning (✅) and states whether they relayed it (📢); this does not verify that it reached every household. What is missing is not a channel, it is hourly information and a record of what the Willaq received and relayed.

## 3. Search methodology

- **Date and who:** 12 Dec 2026, by Person 4 using an AI assistant's web search. One pass of roughly a dozen search rounds in the time available.
- **Search terms (Spanish and English):** "SERFOR 98% incendios forestales quemas agrícolas"; "IGP satélites no detectan quemas pequeñas Cusco"; "University of East Anglia Quechua farmers fire Andes"; "SENAMHI Tambos avisos rediseño"; "CONAF aviso de quemas requisitos"; "DS 016-2012-AG quema residuos agrícolas"; "incendio forestal Calca fallecidos 2026"; "incendios forestales 2024 estado de emergencia INDECI"; "NASA FIRMS VIIRS 375 m"; "Open-Meteo terms"; "Perú aplicativo registro aviso de quemas comunidades Cusco"; "SENAMHI aviso condiciones favorables incendios forestales 2026".
- **Sites reached:** gob.pe (SENAMHI, SERFOR, INDECI, IGP, Presidency, Cusco Regional Government), SINIA/MINAM, IGP repository, Peruvian Congress documents, El Peruano, Andina, El Búho, La República, RPP, Correo, Infobae, Mongabay, ChileAtiende and Chilean press, NASA Earthdata, UEA research portal, app stores.
- **What counted as a "match":** a public tool or process in Peru that delivers hourly, community-level fire-prevention warnings before ignition, relays them offline, or records that they were received.

## 4. What we found

Peru has strong actors for detection (SERFOR, FIRMS), regional weather warnings (SENAMHI), emergency response (INDECI, regional operations centres) and research (IGP, UNSAAC). Burning of agrarian waste is prohibited by law ([S19], previously DS 016-2012-AG), and Cusco has a regional ordinance against burning pasture and forests [S20]. Researchers describe this prohibition as largely unenforced, and as leaving farmers without viable alternatives [S5, S6, S8]. Some of them recommend recognizing and managing traditional controlled burns [S7].

## 5. The specific gap, as hypotheses we tested

We phrase these as things that **may** be true, and we say what would show us we are wrong.

1. **H1: Prevention before ignition.** In our search we found no documented public tool combining hourly local prevention alerts, offline relay and a Willaq confirmation of receipt and relay. *We would be wrong if* a municipality, SERFOR office or NGO already sends hourly, community-level fire-weather warnings in the Sacred Valley and records that they arrived.
2. **H2: Scale of the warning.** SENAMHI's fire advisories are regional and cover several days [S12]. We did not find hourly, community-level guidance in plain language through radio or SMS. *We would be wrong if* SENAMHI or the regional government already sends community-level fire-weather messages by radio, SMS or Tambo boards.
3. **H3: Satellites alone are not enough.** An IGP study reports omission errors of about 90% for small (1–5 ha) burned areas, and recommends hybrid monitoring with local reports [S9]. A community declaration is a second source that can corroborate or question a hotspot. *This is not a validated detection method.* Our cross-check only runs on a historical replay.
4. **H4: Registration models may exclude communal land.** CONAF's system asks for ownership or lease documents and a property roll number [S21]. Researchers note that much land in the southern Peruvian Andes is collectively owned by Quechua communities [S7]. We therefore *hypothesize* that a Chile-style registration may not fit these communities, but we have not tested this with community members.
5. **H5: Delivery is not verified.** We did not find a system, for burns or for the SENAMHI Tambos warnings, that records whether a warning was received and confirmed, and escalates if not. *We would be wrong if* the Tambo network or a municipality has such a procedure.

## 6. Limitations

- **One researcher, one session, a web search tool.** We did not phone municipalities, SERFOR/ATFFS Cusco, SENAMHI or INDECI, and did not interview farmers or community leaders. Local or informal arrangements (WhatsApp groups, community radio, municipal programmes) would not appear in what we searched.
- **App stores:** we did not systematically search Peruvian app stores. The ones we saw were from Spain and the US.
- **Sources are mostly Spanish.** We summarize them in English [see SOURCES.md]; nuance may be lost.
- **Legal tension (important).** Burning agrarian waste is prohibited [S19, S20]. A tool that asks people to declare burns could put declarants at legal risk, and may not be welcomed by authorities. That is why the app does not ask for names or phone numbers, but real adoption would need a clear position from local authorities. Researchers argue for recognizing controlled burns [S5, S7], which would change this picture.
- **The indicator is not validated.** Overlap with SENAMHI and IGP is intentional, since we use their data and concepts, and our weights are our own assumptions (see `docs/CANNOT_DO_YET.md`).
- **Sources age.** Several sources are from 2023–2025; the legal framework changed in Oct 2026 [S19].

## 7. Would this exist if we hadn't built it?

We believe the *components* exist (weather data, satellite detection, plain-language warning design, and burn registers in other countries). We did not find them combined as a community-level prevention loop before ignition (hourly alert, offline relay, Willaq confirmation of receipt and relay) for Andean communities in Peru. We hold that as a hypothesis, and we would update it if the checks in section 5 show otherwise.
