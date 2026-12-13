import Badge from './Badge.jsx';
import { rich, useLang } from '../i18n/index.jsx';

const REPO = 'https://github.com/Belesq/nina-willay';
const ext = { target: '_blank', rel: 'noopener noreferrer' };

// Cover for the About tab. The illustration is AI-generated (declared in the README) and is not a photo of a real place.
// WebP versions (1600/800 px, plus a 720 px crop of the village for phones) of the 2.7 MB PNG from the codex/valley-print branch.
// loading="lazy": it is only downloaded when the About tab is opened.
export function ValleyCover() {
  const { t } = useLang();
  return (
    <figure className="valley-cover col-12">
      <div className="valley-copy">
        <p className="valley-place">{t('cover.place')}</p>
        <h2 className="valley-title">{rich(t('cover.title'))}</h2>
        <p>{t('cover.line')}</p>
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
          alt={t('cover.alt')}
        />
      </picture>
      <figcaption>{t('cover.caption')}</figcaption>
    </figure>
  );
}

// Numbers from docs/VALIDATION.md (exploratory backtest, 12 Dec 2026). Not a validation.
export function ExploratoryCheck() {
  const { t } = useLang();
  return (
    <section className="panel col-12" aria-labelledby="check-h">
      <h2 id="check-h">
        {t('check.title')} <Badge type="replay" /> <Badge type="experimental">{t('check.notValidation')}</Badge>
      </h2>
      <p className="sub">{t('check.sub')}</p>
      <ul>
        {t('check.items').map((x) => <li key={x}>{rich(x)}</li>)}
      </ul>
      <p className="meta">
        {rich(t('check.method'), { doc: (c) => <a href={`${REPO}/blob/main/docs/VALIDATION.md`} {...ext}>{c}</a> })}
      </p>
    </section>
  );
}

const CREDIT_LINKS = {
  om: 'https://open-meteo.com/',
  firms: 'https://firms.modaps.eosdis.nasa.gov/',
  osm: 'https://www.openstreetmap.org/copyright',
  leaflet: 'https://leafletjs.com/',
  minam: 'https://geoservidorperu.minam.gob.pe/',
  inei: 'https://www.inei.gob.pe/media/MenuRecursivo/publicaciones_digitales/Est/CompDptal2025/Cusco2025.pdf',
  sources: `${REPO}/blob/main/docs/SOURCES.md`,
  repo: REPO,
};
const CREDIT_TAGS = Object.fromEntries(Object.entries(CREDIT_LINKS).map(([k, href]) => [k, (c) => <a href={href} {...ext}>{c}</a>]));

export function Credits() {
  const { t } = useLang();
  return (
    <section className="panel col-12" aria-labelledby="credits-h">
      <h2 id="credits-h">{t('credits.title')}</h2>
      <ul className="credits">
        {t('credits.items').map((x) => <li key={x}>{rich(x, CREDIT_TAGS)}</li>)}
      </ul>
      <p className="meta">{t('credits.team')}</p>
    </section>
  );
}
