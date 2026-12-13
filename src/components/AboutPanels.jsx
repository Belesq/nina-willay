import Badge from './Badge.jsx';

const REPO = 'https://github.com/Belesq/nina-willay';
const ext = { target: '_blank', rel: 'noopener noreferrer' };

// Cover for the About tab. The illustration is AI-generated (declared in the README) and is not a photo of a real place.
// WebP versions (1600/800 px, plus a 720 px crop of the village for phones) of the 2.7 MB PNG from the codex/valley-print branch.
// loading="lazy": it is only downloaded when the About tab is opened.
export function ValleyCover() {
  return (
    <figure className="valley-cover col-12">
      <div className="valley-copy">
        <p className="valley-place">Sacred Valley · Cusco, Peru</p>
        <h2 className="valley-title">Before the <em>first spark.</em></h2>
        <p>Lower relative risk hours, warnings that reach people offline, and a check on what satellites see, before anyone lights a fire.</p>
      </div>
      <picture>
        <source media="(max-width: 600px)" srcSet="/valley-phone-720.webp" width="720" height="434" />
        <img
          src="/valley-1600.webp"
          srcSet="/valley-800.webp 800w, /valley-1600.webp 1600w"
          sizes="(max-width: 1240px) 100vw, 1200px"
          width="1600"
          height="533"
          loading="lazy"
          decoding="async"
          alt="Illustration of an Andean valley at sunrise: a river between farming terraces, a small village with tiled roofs and agave plants in the foreground."
        />
      </picture>
      <figcaption>Illustration generated with AI for this prototype; not a photo of a real place.</figcaption>
    </figure>
  );
}

// Numbers from docs/VALIDATION.md (exploratory backtest, 12 Dec 2026). Not a validation.
export function ExploratoryCheck() {
  return (
    <section className="panel col-12" aria-labelledby="check-h">
      <h2 id="check-h">
        Exploratory check <Badge type="replay">Historical replay</Badge> <Badge type="experimental">Not a validation</Badge>
      </h2>
      <p className="sub">
        We compared the indicator with the NASA FIRMS replay for the five pilot points, 1 September–31 October 2026
        (305 community-days, Open-Meteo historical weather).
      </p>
      <ul>
        <li>On the <strong>46</strong> community-days with a FIRMS hotspot within 10 km, the mean daily maximum indicator was <strong>66.2</strong>, versus <strong>58.3</strong> on the 259 days without one (+7.9).</li>
        <li>All 46 hotspot days were High or Very high, but so were 222 of the 259 days without a hotspot: <strong>87.9%</strong> of all days were High or Very high.</li>
        <li>So the indicator is <strong>too broad</strong> and is not calibrated. A hotspot is a heat signal, not an escaped fire, and most may be the planned burns themselves.</li>
      </ul>
      <p className="meta">
        Method and limitations: <a href={`${REPO}/blob/main/docs/VALIDATION.md`} {...ext}>docs/VALIDATION.md</a> (reproduce with{' '}
        <code>node scripts/backtest.mjs</code>).
      </p>
    </section>
  );
}

export function Credits() {
  return (
    <section className="panel col-12" aria-labelledby="credits-h">
      <h2 id="credits-h">Credits and data</h2>
      <ul className="credits">
        <li><a href="https://open-meteo.com/" {...ext}>Weather data by Open-Meteo.com</a> (CC BY 4.0, free non-commercial tier).</li>
        <li><a href="https://firms.modaps.eosdis.nasa.gov/" {...ext}>Fire data: NASA FIRMS</a> (VIIRS 375 m, historical replay).</li>
        <li>Map: <a href="https://www.openstreetmap.org/copyright" {...ext}>© OpenStreetMap contributors</a>, <a href="https://leafletjs.com/" {...ext}>Leaflet</a>.</li>
        <li>Protected area boundary: SERNANP via <a href="https://geoservidorperu.minam.gob.pe/" {...ext}>MINAM Geoservidor</a>.</li>
        <li>Community coordinates: <a href="https://www.inei.gob.pe/media/MenuRecursivo/publicaciones_digitales/Est/CompDptal2025/Cusco2025.pdf" {...ext}>INEI, Compendio Estadístico Cusco 2025</a>.</li>
        <li>All sources with English summaries: <a href={`${REPO}/blob/main/docs/SOURCES.md`} {...ext}>docs/SOURCES.md</a>. Code: <a href={REPO} {...ext}>github.com/Belesq/nina-willay</a>.</li>
      </ul>
      <p className="meta">Nina Willay — Blind Spot Hackathon 2026 prototype by a team of four. Not an official warning system.</p>
    </section>
  );
}
