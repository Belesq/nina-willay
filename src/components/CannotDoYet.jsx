import LegalNote from './LegalNote.jsx';
import { rich, useLang } from '../i18n/index.jsx';

// Mirrors docs/CANNOT_DO_YET.md (text in src/i18n, key cdy). If a feature changes, edit both so they say the same thing.
const SECTIONS = ['risk', 'satellite', 'community', 'language', 'sims', 'legal', 'privacy'];

export default function CannotDoYet() {
  const { t } = useLang();
  return (
    <article className="panel prose col-12" aria-labelledby="cdy-h">
      <h2 id="cdy-h" style={{ marginTop: 0 }}>{t('cdy.title')}</h2>
      <p>{t('cdy.intro')}</p>
      {SECTIONS.map((s) => (
        <details className="limit-topic" key={s} open={s === 'risk'}>
          <summary><h3>{t(`cdy.${s}.h`)}</h3></summary>
          {s === 'legal' && <LegalNote />}
          <ul>
            {t(`cdy.${s}.items`).map((x) => <li key={x}>{rich(x)}</li>)}
          </ul>
        </details>
      ))}
    </article>
  );
}
