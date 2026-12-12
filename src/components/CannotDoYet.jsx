import Badge from './Badge.jsx';
import { IS_MOCK } from '../engine/index.js';
import LegalNote from './LegalNote.jsx';

export default function CannotDoYet() {
  return (
    <article className="panel prose" aria-labelledby="cdy-h">
      <h1 id="cdy-h" style={{ marginTop: 0 }}>What Nina Willay cannot do yet</h1>
      <p>
        Nina Willay is a 24-hour hackathon prototype. We would rather tell you its limits than let it look more finished than it
        is.
      </p>

      <h2>The indicator</h2>
      <ul>
        <li>The risk indicator is <strong>experimental</strong>. Its weights (wind 45%, humidity 35%, dry days 20%) are our assumptions and have <strong>not been validated</strong> against real fire outcomes.</li>
        <li>It is <strong>not a fire probability</strong>. A “lower relative risk” hour is not a guarantee: burns can still escape.</li>
        <li>It does not use slope, fuel type, vegetation moisture or local valley winds, which matter a lot in the Andes.</li>
        <li>Weather forecasts are grid-based and can differ from what a community sees on the ground.</li>
      </ul>

      <h2>Data</h2>
      <ul>
        <li>
          {IS_MOCK ? (
            <>Right now the dashboard runs on a <Badge type="demo">Demo engine</Badge> with fake weather. Live Open-Meteo data arrives when the real engine is connected.</>
          ) : (
            <>Weather comes from Open-Meteo. If the request fails, the app shows an error instead of guessing.</>
          )}
        </li>
        <li>Community locations are approximate district-capital coordinates, not the real fields where people burn.</li>
        <li>Satellite hotspots (NASA FIRMS) miss many small burns, and a hotspot is not a confirmed fire.</li>
        <li>Data such as declarations and the audit log stay in your browser (demo). There is no shared database yet.</li>
      </ul>

      <h2>Language and reach</h2>
      <ul>
        <li>Quechua messages are <strong>not ready</strong>. Only recordings by native speakers will count; we do not present machine translation as reliable.</li>
        <li>No real SMS or calls are sent from this website.</li>
        <li>It has not been tested with any community yet. Message wording, timing and format need to be co-designed with them.</li>
      </ul>

      <LegalNote />

      <h2>What it is not</h2>
      <ul>
        <li>It does not replace official warnings (SENAMHI, INDECI, SERFOR), local authorities or firefighters.</li>
        <li>It does not authorize burning. Follow local rules and authorities.</li>
        <li>It does not blame people or communities for fires.</li>
      </ul>

      <h2>Privacy</h2>
      <ul>
        <li>No real names of people who declare burns and no phone numbers are shown.</li>
        <li>SMS or calls would require prior consent, and reports can be corrected.</li>
      </ul>
    </article>
  );
}
