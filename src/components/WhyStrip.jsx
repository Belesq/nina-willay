import { rich, useLang } from '../i18n/index.jsx';

// Short "why" strip for judges and first-time visitors. Sources are in Spanish;
// English summaries live in docs/SOURCES.md (Person 4).
const S = {
  serfor: 'https://www.congreso.gob.pe/Docs/comisiones2023/PueblosAndinos/files/sesiones/extraordinarias/01_se/expo_serfor_1ra_se_cpaaae_01_09_2023.pdf',
  minedu: 'https://minedu.gob.pe/educacion-ambiental/pdf/2024/cartilla-forestal-docente.pdf',
  igp: 'https://repositorio.igp.gob.pe/bitstreams/75b5fa5f-ae0c-4aff-9e46-c9293ddd1e91/download',
  minam: 'https://andina.pe/agencia/noticia-minam-98-incendios-forestales-es-causado-por-accion-humana-946688.aspx',
  luna: 'https://research-portal.uea.ac.uk/en/publications/burning-perceptions-that-integrate-wellbeing-and-ecosystem-servic/',
  buho: 'https://elbuho.pe/?p=388941',
  andina: 'https://andina.pe/agencia/noticia-cusco-ancash-puno-ucayali-y-pasco-las-regiones-mas-afectadas-incendios-forestales-1043376.aspx',
  peruano: 'https://elperuano.pe/noticia/306588-gobierno-central-articula-acciones-para-reforzar-la-respuesta-ante-incendios-forestales-en-cusco',
};

function Src({ href, children, english }) {
  const { t } = useLang();
  return (
    <a className="src" href={href} target="_blank" rel="noopener noreferrer">
      {children}
      <span className="visually-hidden">{t(english ? 'why.newTabEn' : 'why.newTab')}</span>
    </a>
  );
}

const ENGLISH = new Set(['luna']);
const LINKS = Object.fromEntries(Object.entries(S).map(([k, href]) => [k, (c) => <Src href={href} english={ENGLISH.has(k)}>{c}</Src>]));

export default function WhyStrip() {
  const { t } = useLang();
  return (
    <details className="why col-12" open>
      <summary><h2 className="why-title">{t('why.title')}</h2></summary>
      <div className="why-grid">
        <div>
          <h3>{t('why.problemH')}</h3>
          <p>{rich(t('why.problem'), LINKS)}</p>
        </div>
        <div>
          <h3>{t('why.headlinesH')}</h3>
          <p>{rich(t('why.headlines'), LINKS)}</p>
        </div>
        <div>
          <h3>{t('why.harmH')}</h3>
          <p>{rich(t('why.harm'), LINKS)}</p>
        </div>
        <div>
          <h3>{t('why.existingH')}</h3>
          <p>{rich(t('why.existing'), LINKS)}</p>
        </div>
        <div>
          <h3>{t('why.differentH')}</h3>
          <ul>
            {t('why.different').map((d) => <li key={d}>{rich(d)}</li>)}
          </ul>
        </div>
      </div>
      <p className="why-note meta">{t('why.note')}</p>
    </details>
  );
}
