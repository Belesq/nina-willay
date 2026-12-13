import LegalNote from './LegalNote.jsx';

// Mirrors docs/CANNOT_DO_YET.md. If a feature changes, edit both so they say the same thing.
export default function CannotDoYet() {
  return (
    <article className="panel prose col-12" aria-labelledby="cdy-h">
      <h2 id="cdy-h" style={{ marginTop: 0 }}>What Nina Willay cannot do yet</h2>
      <p>
        Nina Willay is a 24-hour hackathon prototype. We would rather tell you its limits than let it look more finished than it
        is.
      </p>

      <h3>The risk indicator</h3>
      <ul>
        <li><strong>It is experimental and unvalidated.</strong> The weights (wind 0.45, low humidity 0.35, i.e. 100 minus relative humidity, dry days 0.20) are our assumptions. We did not calibrate them against real burn or fire outcomes.</li>
        <li><strong>In a first exploratory check</strong>, every hotspot day scored High or Very high, but so did 88% of all days; the indicator is too broad and is not calibrated. See <code>docs/VALIDATION.md</code>.</li>
        <li><strong>It is not a fire probability</strong> and it never says it guarantees anything. The best it says is “lower relative risk”, with: <em>Experimental indicator. Does not guarantee safety. Follow local rules and authorities.</em></li>
        <li><strong>It uses a small set of variables</strong> (wind, humidity, days since rain). It does not use terrain, fuel type or moisture, burn size, or local knowledge. Missing variables are listed in the app.</li>
        <li><strong>Weather is a forecast for approximate points</strong> (district capitals), not for the field where someone is burning.</li>
        <li><strong>It does not replace</strong> SENAMHI warnings, INDECI, municipal authorities or firefighters.</li>
      </ul>

      <h3>Satellite data</h3>
      <ul>
        <li><strong>Hotspots are a historical replay, not live.</strong> They are real NASA FIRMS VIIRS detections from 3 September to 30 October 2026, loaded from a file in the repo.</li>
        <li><strong>A hotspot is not a confirmed fire.</strong> Satellites can miss small or short burns and can be blocked by cloud or smoke. NASA advises against tactical, local-scale use of these data.</li>
        <li><strong>The cross-check is a demonstration.</strong> Matching a declaration to a hotspot gives a <em>confidence level for the information</em>, never blame on a person or community. It has not been tested in the field.</li>
      </ul>

      <h3>Community data and people</h3>
      <ul>
        <li><strong>Declarations, logs, Willaq events and people are demo data</strong>, stored only in this browser (localStorage). There is no server, no shared register and no real user accounts.</li>
        <li><strong>Willaq (assign, confirm, escalate) is a simulation.</strong> No real person is contacted.</li>
        <li><strong>SMS and voice calls are simulated</strong> in the phone simulator. The web app cannot send any. If the demo video shows a real Twilio message or call, it was a one-time test to the team's own phone.</li>
        <li><strong>We did not test delivery</strong> with real phones, radios or networks, and the app needs an internet connection to load. We cannot show that a warning reached anyone in a community.</li>
        <li><strong>No community user research yet.</strong> We did not interview farmers or community leaders, and we have not tested the wording or the A5 card with them.</li>
      </ul>

      <h3>Language</h3>
      <ul>
        <li><strong>Quechua audio is not recorded yet.</strong> The phone simulator plays a Spanish synthetic voice or silence instead (labelled TEMP AUDIO). Only recordings by native speakers will count. Machine translation is not presented as reliable.</li>
        <li><strong>The project name</strong> (“nina” for fire, “willay” for to tell or warn) is still to be confirmed by a native speaker.</li>
        <li>Radio scripts are in Spanish and English.</li>
      </ul>

      <h3>Simulations and extras</h3>
      <ul>
        <li><strong>The fire-spread simulation</strong> is illustrative only, with made-up parameters (50 m cells, 10 steps, 200 runs). It does not predict any real fire.</li>
        <li><strong>Protected-area proximity</strong> covers only the Machupicchu Historic Sanctuary. It uses the official SERNANP boundary, simplified for the web (about 20 m). The “near protected area” note (within 5 km) is a prompt to check with the park authority, not a legal determination.</li>
        <li><strong>The Bayesian view</strong> uses editable, illustrative assumptions. They are not calibrated values.</li>
        <li><strong>Community-as-sensor questions</strong> adjust the indicator by simple rules, with no validation. Only the reported days without rain change the numbers; smoke direction and crackling grass are recorded as context.</li>
      </ul>

      <h3>Legal and operational</h3>
      <LegalNote />
      <ul>
        <li><strong>Burning agrarian waste is prohibited in Peru</strong> (DS 011-2026-MIDAGRI, Art. 28, which replaced DS 016-2012-AG; see <code>docs/SOURCES.md</code> [S19]), and Cusco has a regional ordinance against burning pasture and forests. Nina Willay does not give legal permission to burn and is not a permit system.</li>
        <li><strong>Authorities have not been consulted or involved.</strong> Any real use would need agreement with local authorities and communities.</li>
        <li><strong>No sustainability or funding is in place.</strong> Ideas in the README are hypotheses.</li>
        <li><strong>Open-Meteo's free tier is for non-commercial use.</strong> A production version would need a paid plan or another data source.</li>
      </ul>

      <h3>Privacy</h3>
      <ul>
        <li><strong>No real names of people who declare burns and no phone numbers</strong> are shown or stored.</li>
        <li><strong>SMS or calls would need prior consent</strong>, and reports can be corrected or removed. More in <code>docs/PRIVACY.md</code>.</li>
      </ul>
    </article>
  );
}
