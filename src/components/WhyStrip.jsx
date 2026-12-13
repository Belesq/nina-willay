// Short "why" strip for judges and first-time visitors. Sources are in Spanish;
// English summaries live in docs/SOURCES.md (Person 4).
const S = {
  serfor: 'https://www.congreso.gob.pe/Docs/comisiones2023/PueblosAndinos/files/sesiones/extraordinarias/01_se/expo_serfor_1ra_se_cpaaae_01_09_2023.pdf',
  minedu: 'https://minedu.gob.pe/educacion-ambiental/pdf/2024/cartilla-forestal-docente.pdf',
  igp: 'https://repositorio.igp.gob.pe/bitstreams/75b5fa5f-ae0c-4aff-9e46-c9293ddd1e91/download',
  buho: 'https://elbuho.pe/?p=388941',
  andina: 'https://andina.pe/agencia/noticia-cusco-ancash-puno-ucayali-y-pasco-las-regiones-mas-afectadas-incendios-forestales-1043376.aspx',
  peruano: 'https://elperuano.pe/noticia/306588-gobierno-central-articula-acciones-para-reforzar-la-respuesta-ante-incendios-forestales-en-cusco',
};

function Src({ href, children }) {
  return (
    <a className="src" href={href} target="_blank" rel="noopener noreferrer">
      {children}
      <span className="visually-hidden"> (opens in a new tab, in Spanish)</span>
    </a>
  );
}

export default function WhyStrip() {
  return (
    <details className="why col-12" open>
      <summary><h2 className="why-title">Why Nina Willay exists</h2></summary>
      <div className="why-grid">
        <div>
          <h3>The problem</h3>
          <p>
            In Peru, about 98% of forest fires come from agricultural burns that get out of control, according to SERFOR,
            the national forest service (<Src href={S.serfor}>SERFOR 2023</Src>; <Src href={S.minedu}>MINEDU 2024</Src>).
            Burning is an essential, traditional farming tool, so bans alone have not worked (
            <Src href={S.igp}>IGP/UNSAAC, Cusco</Src>).
          </p>
        </div>
        <div>
          <h3>After the headlines</h3>
          <p>
            Fires make headlines every dry season, then the rains come and the topic disappears: 2024, 35 deaths and more
            than 63,000 ha burned (<Src href={S.buho}>El Búho</Src>); 2025, 475 fires by September (
            <Src href={S.andina}>Andina</Src>); 2026, active fires in Calca, Anta and La Convención (
            <Src href={S.peruano}>El Peruano</Src>). Prevention has to happen in exactly those quiet months, before the next
            season.
          </p>
        </div>
        <div>
          <h3>What we do differently</h3>
          <ul>
            <li><strong>Before ignition:</strong> lower relative risk hours, or “postpone today”.</li>
            <li><strong>Coordinates and verifies:</strong> burn declarations, Willaq confirmation, satellite cross-check.</li>
            <li><strong>Reaches people offline:</strong> community radio, SMS, voice and a printable card.</li>
          </ul>
        </div>
      </div>
      <p className="why-note meta">Sources in Spanish; English summaries in docs/SOURCES.md.</p>
    </details>
  );
}
